/** Guards for the automatic welcome reply: only human, personal, unanswered mail is answered. */

export type WelcomeHeader = { name: string; value: string };

export type IncomingMessage = {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  labelIds: string[];
  headers: WelcomeHeader[];
};

export type RepliedRow = {
  message_id: string;
  thread_id: string | null;
  sender_email: string;
  replied_at: string | Date;
};

const AUTOMATED_SENDER =
  /(mailer[-_]?daemon|postmaster|no[-_.]?reply|noreply|donotreply|do-not-reply|auto[-_.]?(reply|respond|response|mailer|sent)|bounce|abuse|daemon|owner-|-request@|list-?server|support-?auto|alerts?@|notifications?@|mailer-?sub)/i;

const BOUNCE_SUBJECT =
  /(undelivered|delivery status|delivery failure|delivery incomplete|returned mail|return to sender|mail delivery|failure notice|message delayed|bounced|non[-_ ]?delivery|postel)/i;

const DAY = 86_400_000;

export function senderAddress(from: string): string {
  const match = String(from ?? '').match(/<([^>]+)>/);
  return (match ? match[1] : String(from ?? '')).trim().toLowerCase();
}

export function headerValue(headers: WelcomeHeader[], name: string): string {
  const wanted = name.toLowerCase();
  const found = (headers ?? []).find((header) => String(header.name).toLowerCase() === wanted);
  return found ? String(found.value ?? '') : '';
}

/** True for bounce notices, auto-replies, mailing-list traffic, our own mailbox and anything unreadable. */
export function isAutomatedMessage(message: IncomingMessage, ownAddress: string): boolean {
  const from = senderAddress(message.from);
  if (!from || !from.includes('@')) return true;
  if (ownAddress && from === senderAddress(ownAddress)) return true;
  if (AUTOMATED_SENDER.test(from)) return true;
  const autoSubmitted = headerValue(message.headers, 'auto-submitted').toLowerCase();
  if (autoSubmitted && autoSubmitted !== 'no') return true;
  if (['bulk', 'list', 'junk'].includes(headerValue(message.headers, 'precedence').toLowerCase())) return true;
  if (headerValue(message.headers, 'list-id')) return true;
  if (headerValue(message.headers, 'x-autoreply') || headerValue(message.headers, 'x-autorespond')) return true;
  if (BOUNCE_SUBJECT.test(String(message.subject ?? ''))) return true;
  if ((message.labelIds ?? []).includes('SENT')) return true;
  return false;
}

export function welcomeSubject(originalSubject: string, fallbackSubject: string): string {
  const original = String(originalSubject ?? '').trim();
  if (!original) return String(fallbackSubject ?? '').trim();
  return /^re:/i.test(original) ? original : `Re: ${original}`;
}

/** One welcome per conversation: never to automated mail, never twice to the same message, thread or recent sender. */
export function shouldReply(
  message: IncomingMessage,
  replied: RepliedRow[],
  ownAddress: string,
  cooldownDays: number,
  now = new Date(),
): boolean {
  if (isAutomatedMessage(message, ownAddress)) return false;
  const from = senderAddress(message.from);
  const nowMs = now.getTime();
  return !replied.some(
    (row) =>
      row.message_id === message.id ||
      (!!message.threadId && row.thread_id === message.threadId) ||
      (row.sender_email === from && nowMs - new Date(row.replied_at).getTime() < cooldownDays * DAY),
  );
}

/** One part of a Gmail multipart batch response: its own status, its message, or its failure. */
export type BatchPart = { status: number; json: Record<string, unknown> | null; error: string };

export function batchBoundaryOf(contentType: string): string | null {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(String(contentType ?? ''));
  return match ? (match[1] ?? match[2]).trim() : null;
}

/** Each part carries MIME headers, then an embedded HTTP response whose own headers end before the JSON body. */
export function parseBatchResponse(text: string, boundary: string): BatchPart[] {
  const marker = `--${boundary}`;
  return String(text ?? '')
    .split(marker)
    .map((chunk) => chunk.replace(/^\r?\n/, ''))
    .filter((chunk) => chunk.trim() && chunk.trim() !== '--')
    .map((chunk) => {
      const outer = chunk.search(/\r?\n\r?\n/);
      const inner = outer < 0 ? '' : chunk.slice(outer).replace(/^\r?\n\r?\n/, '');
      const innerSplit = inner.search(/\r?\n\r?\n/);
      const statusLine = innerSplit < 0 ? inner : inner.slice(0, innerSplit);
      const body = innerSplit < 0 ? '' : inner.slice(innerSplit).replace(/^\r?\n\r?\n/, '');
      const status = Number(/^HTTP\/[\d.]+\s+(\d{3})/.exec(statusLine.trim())?.[1] ?? 0);
      if (status < 200 || status > 299) return { status, json: null, error: body.slice(0, 500) };
      try {
        return { status, json: JSON.parse(body) as Record<string, unknown>, error: '' };
      } catch {
        return { status, json: null, error: 'Unreadable batch part' };
      }
    });
}

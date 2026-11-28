// Automatic welcome reply for the achotikala.libi mailbox: answers each new personal
// message with the stored "inbound_welcome" draft in the same event-styled layout.
// Runs from the scheduler only. It never answers bounce notices, auto-replies,
// mailing-list traffic or our own mailbox, and never answers the same conversation twice.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { eventEmailHtml } from '../_shared/eventEmailHtml.ts';
import { isInboundWelcome } from '../_shared/informationEmail.ts';
import {
  batchBoundaryOf,
  headerValue,
  parseBatchResponse,
  senderAddress,
  shouldReply,
  welcomeSubject,
  type IncomingMessage,
  type RepliedRow,
} from '../_shared/inboundWelcome.ts';

const GATEWAY = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1';
const BATCH = 'https://connector-gateway.lovable.dev/google_mail/batch/gmail/v1';
const MAX_PER_RUN = 10;
const COOLDOWN_DAYS = 14;
const METADATA_HEADERS = [
  'From', 'Subject', 'Date', 'Message-ID', 'In-Reply-To', 'References',
  'Auto-Submitted', 'Precedence', 'List-Id', 'X-Autoreply', 'X-Autorespond',
];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const b64 = (value: string) =>
  btoa(Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join(''));
const encodeRaw = (value: string) => b64(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const mimeHeader = (value: string) => (/^[\x00-\x7F]*$/.test(value) ? value : `=?UTF-8?B?${b64(value)}?=`);

function toMessage(part: Record<string, unknown>): IncomingMessage {
  const payload = (part.payload ?? {}) as { headers?: { name?: string; value?: string }[] };
  const headers = (payload.headers ?? []).map((header) => ({
    name: String(header.name ?? ''),
    value: String(header.value ?? ''),
  }));
  return {
    id: String(part.id ?? ''),
    threadId: String(part.threadId ?? ''),
    from: headerValue(headers, 'From'),
    subject: headerValue(headers, 'Subject'),
    labelIds: Array.isArray(part.labelIds) ? part.labelIds.map(String) : [],
    headers,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const url = Deno.env.get('SUPABASE_URL');
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const gatewayKey = Deno.env.get('LOVABLE_API_KEY');
    const gmailKey = Deno.env.get('GOOGLE_MAIL_API_KEY_1');
    if (!url || !service || !gatewayKey || !gmailKey) return json({ error: 'Welcome reply is not configured' }, 503);

    const db = createClient(url, service);
    const { data: draft, error: draftError } = await db
      .from('event_communications')
      .select('*')
      .eq('message_kind', 'inbound_welcome')
      .order('updated_at', { ascending: false })
      .maybeSingle();
    if (draftError) return json({ error: draftError.message }, 500);
    if (!draft || !isInboundWelcome(draft) || !String(draft.body ?? '').trim()) {
      return json({ error: 'Welcome draft is missing' }, 404);
    }

    const headers = { Authorization: `Bearer ${gatewayKey}`, 'X-Connection-Api-Key': gmailKey };
    const profile = await fetch(`${GATEWAY}/users/me/profile`, { headers });
    if (!profile.ok) {
      const details = await profile.text();
      console.error(`Gmail profile [${profile.status}]: ${details}`);
      return json({ error: 'Gmail request failed', status: profile.status, details }, profile.status);
    }
    const ownAddress = senderAddress(String((await profile.json()).emailAddress ?? ''));

    const query = encodeURIComponent('is:unread -in:sent newer_than:7d');
    const list = await fetch(`${GATEWAY}/users/me/messages?maxResults=25&q=${query}`, { headers });
    if (!list.ok) {
      const details = await list.text();
      console.error(`Gmail list [${list.status}]: ${details}`);
      return json({ error: 'Gmail request failed', status: list.status, details }, list.status);
    }
    const listed = (await list.json()) as { messages?: { id?: string }[] };
    const ids = (listed.messages ?? []).map((message) => String(message.id ?? '')).filter(Boolean);
    if (!ids.length) return json({ checked: 0, replied: 0, skipped: 0 });

    // One multipart batch instead of one gateway request per message.
    const boundary = `welcome${crypto.randomUUID().replace(/-/g, '')}`;
    const fields = METADATA_HEADERS.map((name) => `&metadataHeaders=${name}`).join('');
    const parts = ids
      .map((id) =>
        `--${boundary}\r\nContent-Type: application/http\r\nContent-ID: <part-${id}>\r\n\r\n`
        + `GET /gmail/v1/users/me/messages/${id}?format=metadata${fields}\r\n`
      )
      .join('');
    const batch = await fetch(BATCH, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': `multipart/mixed; boundary=${boundary}` },
      body: `${parts}--${boundary}--\r\n`,
    });
    const batchText = await batch.text();
    if (!batch.ok) {
      console.error(`Gmail batch [${batch.status}]: ${batchText.slice(0, 500)}`);
      return json({ error: 'Gmail request failed', status: batch.status, details: batchText.slice(0, 500) }, batch.status);
    }
    const batchBoundary = batchBoundaryOf(batch.headers.get('content-type') ?? '');
    if (!batchBoundary) return json({ error: 'Gmail batch response had no boundary' }, 502);
    const batchParts = parseBatchResponse(batchText, batchBoundary);
    const failedParts = batchParts.filter((part) => !part.json);
    if (failedParts.length) console.error(`Gmail batch parts failed: ${failedParts.map((part) => `${part.status}`).join(', ')}`);

    const messages = batchParts.filter((part) => part.json).map((part) => toMessage(part.json!));
    const { data: rows, error: rowsError } = await db
      .from('inbound_welcome_replies')
      .select('message_id,thread_id,sender_email,replied_at');
    if (rowsError) return json({ error: rowsError.message }, 500);
    const replied: RepliedRow[] = rows ?? [];

    const logoUrl = /^https:\/\/[^\s"']+$/.test(String(draft.brand_logo_url ?? '')) ? String(draft.brand_logo_url) : '';
    const logoHtml = draft.show_brand_logo && logoUrl
      ? `<img src="${logoUrl}" alt="אחותי כלה" width="100" style="max-width:120px;max-height:72px;object-fit:contain;margin:8px;vertical-align:middle">`
      : '';
    const html = eventEmailHtml({
      title: String(draft.title ?? ''),
      body: String(draft.body ?? ''),
      registrationHref: '',
      logoHtml,
      coverUrl: /^https:\/\/[^\s"']+$/.test(String(draft.cover_image ?? '')) ? String(draft.cover_image) : '',
      event: {},
      information: true,
    });

    let sent = 0;
    const skipped: { id: string; reason: string }[] = [];
    for (const message of messages) {
      if (sent >= MAX_PER_RUN) break;
      if (!message.id || !shouldReply(message, replied, ownAddress, COOLDOWN_DAYS)) {
        skipped.push({ id: message.id, reason: 'already answered or not a personal message' });
        continue;
      }
      const sender = senderAddress(message.from);
      // Claim before sending so two overlapping runs can never answer the same message twice.
      const claim = await db
        .from('inbound_welcome_replies')
        .upsert(
          { message_id: message.id, thread_id: message.threadId || null, sender_email: sender },
          { onConflict: 'message_id', ignoreDuplicates: true },
        )
        .select('message_id');
      if (claim.error) return json({ error: claim.error.message }, 500);
      if (!claim.data?.length) {
        skipped.push({ id: message.id, reason: 'claimed by another run' });
        continue;
      }

      const messageId = headerValue(message.headers, 'Message-ID');
      const references = [headerValue(message.headers, 'References'), messageId].filter(Boolean).join(' ');
      const mime = [
        `To: ${sender}`,
        `Subject: ${mimeHeader(welcomeSubject(message.subject, String(draft.subject ?? '')))}`,
        ...(messageId ? [`In-Reply-To: ${messageId}`] : []),
        ...(references ? [`References: ${references}`] : []),
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        b64(html),
      ].join('\r\n');

      const send = await fetch(`${GATEWAY}/users/me/messages/send`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: encodeRaw(mime) }),
      });
      if (!send.ok) {
        const details = await send.text();
        console.error(`Welcome send [${send.status}]: ${details}`);
        // Release the claim so a later run can try this message again.
        await db.from('inbound_welcome_replies').delete().eq('message_id', message.id);
        skipped.push({ id: message.id, reason: 'send failed' });
        continue;
      }

      const mark = await fetch(`${GATEWAY}/users/me/messages/${message.id}/modify`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ removeLabelIds: ['UNREAD'] }),
      });
      if (!mark.ok) console.error(`Gmail mark read [${mark.status}]: ${await mark.text()}`);

      replied.push({ message_id: message.id, thread_id: message.threadId || null, sender_email: sender, replied_at: new Date().toISOString() });
      sent += 1;
    }

    return json({ checked: messages.length, replied: sent, skipped: skipped.length, unreadable_parts: failedParts.length });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
});

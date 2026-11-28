import {
  batchBoundaryOf,
  isAutomatedMessage,
  parseBatchResponse,
  senderAddress,
  shouldReply,
  welcomeSubject,
  type IncomingMessage,
  type RepliedRow,
} from './inboundWelcome.ts';

function assert(value: boolean) {
  if (!value) throw new Error('Assertion failed');
}

const OWN = 'achotikala.libi@gmail.com';

const human = (over: Partial<IncomingMessage> = {}): IncomingMessage => ({
  id: 'msg-1',
  threadId: 'thread-1',
  from: 'Rivka Levi <rivka.levi@example.com>',
  subject: 'אני מעוניינת להצטרף',
  labelIds: ['UNREAD', 'INBOX'],
  headers: [
    { name: 'From', value: 'Rivka Levi <rivka.levi@example.com>' },
    { name: 'Subject', value: 'אני מעוניינת להצטרף' },
  ],
  ...over,
});

const answered = (over: Partial<RepliedRow> = {}): RepliedRow => ({
  message_id: 'msg-1',
  thread_id: 'thread-1',
  sender_email: 'rivka.levi@example.com',
  replied_at: '2026-11-28T10:00:00.000Z',
  ...over,
});

const now = new Date('2026-11-28T12:00:00.000Z');

Deno.test('personal inquiry from a real woman is answered', () =>
  assert(shouldReply(human(), [], OWN, 14, now)));

Deno.test('bounce address is never answered', () => {
  assert(isAutomatedMessage(human({ from: 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>' }), OWN));
  assert(!shouldReply(human({ from: 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>' }), [], OWN, 14, now));
});

Deno.test('no-reply address is never answered', () =>
  assert(isAutomatedMessage(human({ from: 'Achoti Kala <no-reply@achotikala.com>' }), OWN)));

Deno.test('auto-submitted header is never answered', () =>
  assert(!shouldReply(human({ headers: [{ name: 'Auto-Submitted', value: 'auto-replied' }] }), [], OWN, 14, now)));

Deno.test('out-of-office autoreply is never answered', () =>
  assert(!shouldReply(human({ headers: [{ name: 'X-Autoreply', value: 'yes' }] }), [], OWN, 14, now)));

Deno.test('mailing list message is never answered', () =>
  assert(!shouldReply(human({ headers: [{ name: 'List-Id', value: '<team.example.com>' }] }), [], OWN, 14, now)));

Deno.test('bulk precedence is never answered', () =>
  assert(!shouldReply(human({ headers: [{ name: 'Precedence', value: 'bulk' }] }), [], OWN, 14, now)));

Deno.test('delivery failure subject is never answered', () =>
  assert(!shouldReply(human({ subject: 'Undelivered Mail Returned to Sender' }), [], OWN, 14, now)));

Deno.test('message from our own mailbox is never answered', () =>
  assert(!shouldReply(human({ from: `Achoti Kala <${OWN}>` }), [], OWN, 14, now)));

Deno.test('unreadable sender is never answered', () =>
  assert(!shouldReply(human({ from: '' }), [], OWN, 14, now)));

Deno.test('the same message is answered only once', () =>
  assert(!shouldReply(human(), [answered()], OWN, 14, now)));

Deno.test('the same conversation is answered only once', () =>
  assert(!shouldReply(human({ id: 'msg-2' }), [answered({ message_id: 'msg-1' })], OWN, 14, now)));

Deno.test('the same sender is not answered twice inside the cooldown', () =>
  assert(!shouldReply(human({ id: 'msg-2', threadId: 'thread-2' }), [answered()], OWN, 14, now)));

Deno.test('the same sender is answered again after the cooldown', () =>
  assert(shouldReply(
    human({ id: 'msg-2', threadId: 'thread-2' }),
    [answered({ replied_at: '2026-11-01T10:00:00.000Z' })],
    OWN,
    14,
    now,
  )));

Deno.test('reply keeps the original subject', () =>
  assert(welcomeSubject('אני מעוניינת להצטרף', 'יש מקום גם בשבילך.') === 'Re: אני מעוניינת להצטרף'));

Deno.test('reply does not stack Re: prefixes', () =>
  assert(welcomeSubject('Re: שלום', 'יש מקום גם בשבילך.') === 'Re: שלום'));

Deno.test('empty subject falls back to the draft subject', () =>
  assert(welcomeSubject('   ', 'יש מקום גם בשבילך.') === 'יש מקום גם בשבילך.'));

Deno.test('sender address is read out of a display name', () =>
  assert(senderAddress('Rivka Levi <Rivka.Levi@Example.com>') === 'rivka.levi@example.com'));

const BOUNDARY = 'batch_TESTboundary';
const fixture = `\r\n--${BOUNDARY}\r\nContent-Type: application/http\r\nContent-ID: <response-part-1>\r\n\r\n`
  + 'HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{"id":"m1","threadId":"t1","labelIds":["UNREAD"]}\r\n'
  + `--${BOUNDARY}\r\nContent-Type: application/http\r\nContent-ID: <response-part-2>\r\n\r\n`
  + 'HTTP/1.1 404 Not Found\r\nContent-Type: application/json\r\n\r\n{"error":{"code":404,"message":"notFound"}}\r\n'
  + `--${BOUNDARY}--\r\n`;

Deno.test('batch boundary is read from the response header', () => {
  assert(batchBoundaryOf(`multipart/mixed; boundary=${BOUNDARY}`) === BOUNDARY);
  assert(batchBoundaryOf(`multipart/mixed; boundary="${BOUNDARY}"`) === BOUNDARY);
  assert(batchBoundaryOf('application/json') === null);
});

Deno.test('batch part with a 200 status becomes its message', () => {
  const parts = parseBatchResponse(fixture, BOUNDARY);
  assert(parts.length === 2);
  assert(parts[0].status === 200);
  assert(String(parts[0].json?.id ?? '') === 'm1');
});

Deno.test('batch part with a failed status is kept as an error', () => {
  const parts = parseBatchResponse(fixture, BOUNDARY);
  assert(parts[1].status === 404);
  assert(parts[1].json === null);
  assert(parts[1].error.includes('notFound'));
});

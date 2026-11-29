export type CommunicationSchedule = {
  frequency: 'once' | 'daily' | 'weekly' | 'fortnightly' | 'monthly' | 'days';
  hour: number;
  weekday: number;
  interval: number;
  start: string;
  end: string;
  count: number | null;
};

const parts = (date: Date) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
}).formatToParts(date).map(p => [p.type, p.value]));
export function israelDate(date = new Date()): string {
  const p = parts(date);
  return `${p.year}-${p.month}-${p.day}`;
}
function localHour(day: string, hour: number): Date {
  const desired = Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
  let result = desired;
  for (let i = 0; i < 3; i++) {
    const p = parts(new Date(result));
    const represented = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:00:00Z`);
    result += desired - represented;
  }
  return new Date(result);
}
export function nextScheduledAt(s: CommunicationSchedule, after: Date, completed = 0): string | null {
  if (s.count !== null && completed >= s.count) return null;
  if (s.frequency === 'once' && completed > 0) return null;
  const anchor = Date.parse(`${s.start}T00:00:00Z`);
  if (!Number.isFinite(anchor) || !Number.isInteger(s.hour) || s.hour < 0 || s.hour > 23 || s.interval < 1) return null;
  const first = Math.max(anchor, Date.parse(`${israelDate(after)}T00:00:00Z`));
  for (let i = 0; i < 3660; i++) {
    const utc = new Date(first + i * 86400000);
    const day = utc.toISOString().slice(0, 10);
    if (s.end && day > s.end) return null;
    const delta = Math.round((utc.getTime() - anchor) / 86400000);
    const match = s.frequency === 'once' ? delta === 0
      : s.frequency === 'daily' ? true
      : s.frequency === 'days' ? delta % s.interval === 0
      : s.frequency === 'monthly' ? utc.getUTCDate() === new Date(anchor).getUTCDate()
      : utc.getUTCDay() === s.weekday && (s.frequency !== 'fortnightly' || Math.floor(delta / 7) % 2 === 0);
    if (!match) continue;
    const candidate = localHour(day, s.hour);
    if (candidate > after) return candidate.toISOString();
  }
  return null;
}

export function inquiryNamesBody(body: string, names: string[]): string {
  return body.replace(/\{\{unanswered_boys\}\}/g, names.map(name => `${name.replace(/[\r\n*#\[\]<>]/g, ' ').trim()}?`).join('\n\n'));
}
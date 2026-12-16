import { informationBlocks, isInboundWelcome } from '../../../supabase/functions/_shared/informationEmail';
import { safeRegistrationHref, registrationLabel } from '../../../supabase/functions/_shared/registration';
import type { CommunicationSchedule } from '../../../supabase/functions/_shared/communicationSchedule';
export { registrationLabel };

export type CommunicationDraft = {
  id?: string;
  event_id: string | null;
  communication_kind?: 'event' | 'system';
  cover_image?: string;
  system_post_id?: string | null;
  published_at?: string | null;
  subject: string;
  title: string;
  body: string;
  registration_url: string;
  brand_logo_url: string;
  show_brand_logo: boolean;
  extra_logos: { url: string; alt: string }[];
  audience: string;
  google_label: string;
  message_kind: string;
  planned_at: string | null;
  schedule_config?: CommunicationSchedule | null;
  schedule_enabled?: boolean;
  next_send_at?: string | null;
  completed_sends?: number;
  automation_state?: string;
  automation_error?: string | null;
  occurrence_at?: string | null;
  occurrence_snapshot?: unknown;
  claimed_at?: string | null;
};

/** A new campaign must never inherit the welcome-only delivery restriction. */
export function newSystemCommunication(): CommunicationDraft {
  return { event_id: null, communication_kind: 'system', cover_image: '', subject: '', title: '', body: '', registration_url: '', brand_logo_url: '', show_brand_logo: true, extra_logos: [], audience: 'website', google_label: '', message_kind: 'announcement', planned_at: null };
}

export function initialSystemCommunication(history: CommunicationDraft[]): CommunicationDraft {
  return history.find(item => !isInboundWelcome(item)) ?? newSystemCommunication();
}

export function tickchakLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "tickchak.co.il" || url.hostname.endsWith(".tickchak.co.il"));
  } catch { return false; }
}

/**
 * Registration is optional — not every event has an online registration link.
 * An empty value means "no button"; filled values accept Tickchak or a single mailto address.
 */
export function registrationHref(value: string): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return "";
  return safeRegistrationHref(trimmed) ?? "";
}

/**
 * Simple text marks shared by the email and WhatsApp:
 * **מילים** = bold, a line starting with "## " = larger text.
 */
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));

export function bodyToHtml(body: string): string {
  return body.split("\n").map((line) => {
    const large = line.startsWith("## ");
    const html = escapeHtml(large ? line.slice(3) : line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    return large ? `<span style="font-size:22px;font-weight:bold;line-height:1.5">${html}</span>` : html;
  }).join("<br>");
}

export function bodyToWhatsapp(body: string, information = false): string {
  if (information) return informationBlocks(body).map(block => {
    const text = block.text.replace(/\*\*(.+?)\*\*/g, "*$1*");
    if (block.kind === 'button') return `${text}\n${block.href}`;
    return block.kind === 'heading' ? `*${text.replace(/\*/g, "")}*` : text;
  }).join("\n\n");
  return body.split("\n").map((line) => {
    const large = line.startsWith("## ");
    const text = (large ? line.slice(3) : line).replace(/\*\*(.+?)\*\*/g, "*$1*");
    return large && text.trim() ? `*${text.replace(/\*/g, "")}*` : text;
  }).join("\n");
}

type WhatsappEvent = { date_tbd?: boolean | null; event_date?: string | null; event_time?: string | null; location?: string | null; city?: string | null; capacity?: number | null; early_price?: number | null; early_price_deadline?: string | null; regular_price?: number | null };

/** Same Hebrew date wording as the email: weekday, day and month. */
const hebrewDay = (iso: string | null | undefined, withWeekday = true) => {
  if (!iso) return "";
  const date = new Date(`${String(iso).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleDateString("he-IL", { ...(withWeekday ? { weekday: "long" } : {}), day: "numeric", month: "long", timeZone: "UTC" });
};

/**
 * WhatsApp layout mirrors the email card: bold title on top, the date/day/time,
 * place and seats with the same icons as the email right under it, then the
 * details, prices and registration at the bottom.
 */
export function whatsappMessage(draft: Pick<CommunicationDraft, "title" | "body" | "registration_url"> & { communication_kind?: string }, event?: WhatsappEvent): string {
  const when = !event ? "" : event.date_tbd === true ? "פרטים בקרוב" : [hebrewDay(event.event_date), event.event_time].filter(Boolean).join(" · ");
  const where = event ? [event.location, event.city].filter(Boolean).join(" · ") : "";
  const seats = event?.capacity != null ? `${event.capacity} מקומות` : "";
  const facts = [
    when ? `📅 ${when}` : "",
    where ? `📍 ${where}` : "",
    seats ? `👥 ${seats}` : "",
  ].filter(Boolean).join("\n");
  const prices = event ? [
    event.early_price != null ? `רישום מוקדם: ₪${event.early_price}${event.early_price_deadline ? ` · עד ${hebrewDay(event.early_price_deadline, false)}` : ""}` : "",
    event.regular_price != null ? `רישום רגיל: ₪${event.regular_price}` : "",
  ].filter(Boolean).join("\n") : "";
  return [
    draft.title ? `*${draft.title.replace(/\*/g, "")}*` : "",
    facts,
    bodyToWhatsapp(draft.body, draft.communication_kind === "system"),
    prices,
    registrationHref(draft.registration_url) ? (draft.registration_url.startsWith('mailto:') ? registrationLabel(draft.registration_url) : `להרשמה בטיקצ׳אק:\n${draft.registration_url}`) : "",
  ].filter(Boolean).join("\n\n");
}

export function plannedInstant(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Gmail allows at most 500 recipients in one message; keep a safe margin. */
export const WAVE_CAP = 450;

/**
 * Hidden-copy sending goes out in waves on the same day: the whole list when it
 * already fits in one message, otherwise roughly half of what is left.
 */
export function nextWaveSize(remaining: number): number {
  if (remaining <= 0) return 0;
  if (remaining <= WAVE_CAP) return remaining;
  return Math.min(WAVE_CAP, Math.ceil(remaining / 2));
}
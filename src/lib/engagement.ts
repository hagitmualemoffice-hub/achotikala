import { z } from "zod";

export const brideEmailSchema = z.string().trim().max(254).email("יש להזין כתובת מייל תקינה").or(z.literal(""));
export const congratulationsLabel = "רוצה לכתוב לכלה מזל טוב? זו כתובת המייל שלה לתגובות:";
export function brideEmail(value?: string | null): string | null {
  const parsed = brideEmailSchema.safeParse(value?.trim() ?? "");
  return parsed.success && parsed.data ? parsed.data : null;
}
export function engagementContactText(value?: string | null): string {
  const email = brideEmail(value);
  return email ? `${congratulationsLabel}\n${email}` : "";
}
export function engagementContactHref(value?: string | null): string | undefined {
  const email = brideEmail(value);
  return email ? `mailto:${email}?subject=${encodeURIComponent("מזל טוב ❤️")}` : undefined;
}
export function withEngagementContact(body: string, value?: string | null): string {
  const clean = body.split("\n").filter((line, index, lines) => line !== congratulationsLabel && lines[index - 1] !== congratulationsLabel).join("\n").trimEnd();
  const contact = engagementContactText(value);
  return contact ? `${clean}\n\n${contact}` : clean;
}

export type EngagementNames = {
  bride_first_name: string;
  bride_last_name: string;
  groom_first_name: string;
  groom_last_name: string;
  bride_email?: string | null;
};

export type EngagementAnnouncement = EngagementNames & {
  id: string;
  mobile_image_url: string;
  desktop_image_url: string;
  published_at: string;
  communication_id?: string | null;
};

/** An announcement stays on the site for one calendar month from publication. */
export function engagementVisibleUntil(publishedAt: string): Date {
  const until = new Date(publishedAt);
  until.setMonth(until.getMonth() + 1);
  return until;
}

export function isEngagementVisible(publishedAt: string, now: Date = new Date()): boolean {
  const published = new Date(publishedAt);
  return published <= now && now < engagementVisibleUntil(publishedAt);
}

const join = (...parts: string[]) => parts.map(part => part.trim()).filter(Boolean).join(" ");
export const brideName = (names: EngagementNames) => join(names.bride_first_name, names.bride_last_name);
export const groomName = (names: EngagementNames) => join(names.groom_first_name, names.groom_last_name);
export const engagementAlt = (names: EngagementNames) => `יש לנו כלה: ${brideName(names)} ו${groomName(names)}`;

/** Wording taken from the announcement artwork itself. */
export function engagementEmailText(names: EngagementNames) {
  return {
    subject: "יש לנו כלה ❤️",
    title: `יש לנו כלה!! ${brideName(names)} ו${groomName(names)}`.slice(0, 80),
    body: withEngagementContact("מתרגשות איתך אחות אהובה ❤️\n\n## מאחלות לך באהבה\n\nאת כל הטוב שבעולם. שתהיו שמחים זה בזו, שתהיה ביניכם אהבה, אחווה שלום ורעות. שהקדוש ברוך הוא יהיה ביניכם ואיתכם.", names.bride_email),
  };
}

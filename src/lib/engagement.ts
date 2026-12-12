export type EngagementNames = {
  bride_first_name: string;
  bride_last_name: string;
  groom_first_name: string;
  groom_last_name: string;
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
    subject: `יש לנו כלה!! מזל טוב ל${brideName(names)} ❤️`,
    title: `יש לנו כלה!! ${brideName(names)} ו${groomName(names)}`.slice(0, 80),
    body: "מתרגשות איתך אחות אהובה ❤️\n\n## מאחלות לך באהבה\n\nאת כל הטוב שבעולם. שתהיו שמחים זה בזו, שתהיה ביניכם אהבה, אחווה שלום ורעות. שהקדוש ברוך הוא יהיה ביניכם ואיתכם.",
  };
}

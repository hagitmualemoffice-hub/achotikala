import { describe, expect, it } from "vitest";
import { brideEmail, engagementContactHref, engagementEmailText, isEngagementVisible, withEngagementContact } from "./engagement";

describe("engagement announcements", () => {
  const published = "2026-12-12T10:00:00Z";
  it("stays on the site for one month from publication", () => {
    expect(isEngagementVisible(published, new Date("2026-12-12T10:00:01Z"))).toBe(true);
    expect(isEngagementVisible(published, new Date("2027-01-12T09:59:00Z"))).toBe(true);
    expect(isEngagementVisible(published, new Date("2027-01-12T10:00:00Z"))).toBe(false);
    expect(isEngagementVisible(published, new Date("2026-12-12T09:00:00Z"))).toBe(false);
  });
  it("puts the bride and groom names in the mailing text", () => {
    const text = engagementEmailText({ bride_first_name: "רחלי", bride_last_name: "בלאנק", groom_first_name: "משה", groom_last_name: "אליעזר כץ" });
    expect(text.subject).toBe("יש לנו כלה ❤️");
    expect(text.title).toContain("משה אליעזר כץ");
  });
  it("includes the supplied bride email without adding names to the subject", () => {
    const text = engagementEmailText({ bride_first_name: "כלה", bride_last_name: "", groom_first_name: "חתן", groom_last_name: "", bride_email: "bride@example.com" });
    expect(text.body).toContain("bride@example.com");
    expect(text.subject).toBe("יש לנו כלה ❤️");
    expect(engagementContactHref("bride@example.com")).toBe(`mailto:bride@example.com?subject=${encodeURIComponent("מזל טוב ❤️")}`);
  });
  it.each([null, "", "invalid", "bride@example.com\nBcc:other@example.com"])("omits empty or invalid contacts: %s", email => {
    expect(brideEmail(email)).toBeNull();
    expect(withEngagementContact("ברכה", email)).toBe("ברכה");
  });
  it("replaces the contact in existing drafts without losing edited wording or duplicating it", () => {
    const old = withEngagementContact("ברכה בעריכה אישית", "old@example.com");
    const updated = withEngagementContact(old, "new@example.com");
    expect(updated).toContain("ברכה בעריכה אישית");
    expect(updated).not.toContain("old@example.com");
    expect(withEngagementContact(updated, "new@example.com")).toBe(updated);
    expect(withEngagementContact(updated, null)).toBe("ברכה בעריכה אישית");
  });
});

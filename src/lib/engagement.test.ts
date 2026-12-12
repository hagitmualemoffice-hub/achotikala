import { describe, expect, it } from "vitest";
import { engagementEmailText, isEngagementVisible } from "./engagement";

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
    expect(text.subject).toContain("רחלי בלאנק");
    expect(text.title).toContain("משה אליעזר כץ");
  });
});

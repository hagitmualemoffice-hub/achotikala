import { describe, expect, it } from "vitest";
import { parseEventText, plainEventText } from "./eventText";

describe("event description emphasis and subheadings", () => {
  it("turns marked words into bold and a marked line into a subheading", () => {
    expect(parseEventText("ערב **מיוחד** לכולן\n## מה בתוכנית\nלימוד\nוקפה")).toEqual([
      { heading: false, spans: [{ text: "ערב ", bold: false }, { text: "מיוחד", bold: true }, { text: " לכולן", bold: false }] },
      { heading: true, spans: [{ text: "מה בתוכנית", bold: false }] },
      { heading: false, spans: [{ text: "לימוד\nוקפה", bold: false }] },
    ]);
  });
  it("leaves an older description without marks exactly as written", () => {
    expect(parseEventText("שורה אחת\n\nשורה שתיים")).toEqual([{ heading: false, spans: [{ text: "שורה אחת\n\nשורה שתיים", bold: false }] }]);
    expect(plainEventText("שורה אחת\n\nשורה שתיים")).toBe("שורה אחת\n\nשורה שתיים");
  });
  it("removes the marks where the text is shown plainly", () => {
    expect(plainEventText("## כותרת\nערב **מיוחד**")).toBe("כותרת\nערב מיוחד");
  });
});

import { describe, expect, it } from "vitest";
import {
  additionalHomeNeeds,
  featuredHomeNeeds,
  homeNeeds,
  whatsappUrl,
} from "./homeNeeds";

describe("homepage needs strip", () => {
  it("shows six featured needs first and five more only after expansion", () => {
    expect(featuredHomeNeeds).toHaveLength(6);
    expect(additionalHomeNeeds).toHaveLength(5);
    expect(homeNeeds.slice(0, 6).map((need) => need.id)).toEqual(
      featuredHomeNeeds.map((need) => need.id),
    );
  });

  it("gives every need a need title, an initiative and a working action", () => {
    for (const need of homeNeeds) {
      expect(need.needTitle.trim()).not.toBe("");
      expect(need.initiative.trim()).not.toBe("");
      expect(need.cta.trim()).not.toBe("");
      expect(
        need.to || need.href || need.contact?.whatsapp || need.contact?.email,
      ).toBeTruthy();
    }
  });

  it("keeps the consultation contact details supplied for רוחמה זיונס", () => {
    const consultation = homeNeeds.find((need) => need.id === "consultation-ruachma");
    expect(consultation?.contact?.whatsapp).toBe("0522764629");
    expect(consultation?.contact?.email).toBe("batelch19@gmail.com");
    expect(whatsappUrl("0522764629")).toBe("https://wa.me/972522764629");
  });

  it("states that medicine-fridge help follows medical and storage rules", () => {
    const fridge = homeNeeds.find((need) => need.id === "medicine-fridge");
    expect(fridge?.popupNote).toContain("הנחיות רפואיות");
    expect(fridge?.to).toBe("/medicine-fridge");
  });
});

import { expect, it } from "vitest";
import { mailingSignupReady } from "./mailingSignup";

it("requires confirmation of being a single Haredi woman for mailing signup", () => {
  expect(mailingSignupReady(false, true, false, false)).toBe(false);
  expect(mailingSignupReady(true, true, false, false)).toBe(true);
});
it("requires the age 28 and above confirmation", () => {
  expect(mailingSignupReady(true, false, false, false)).toBe(false);
  expect(mailingSignupReady(true, true, false, false)).toBe(true);
});
it("requires community rules only when WhatsApp is selected", () => {
  expect(mailingSignupReady(true, true, true, false)).toBe(false);
  expect(mailingSignupReady(true, true, true, true)).toBe(true);
  expect(mailingSignupReady(true, true, false, false)).toBe(true);
});
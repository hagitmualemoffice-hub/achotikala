import { describe, expect, it } from "vitest";
import type { EventItem } from "@/data/events";
import { placeUnopenedAfterNearest, upcomingEvents } from "./upcomingEvents";

const event = (id: string, date: string): EventItem => ({
  id, date, title: id, description: "", time: "20:00", location: "",
  registration: { type: "external" },
});
const now = new Date(2026, 10, 28, 12);

describe("homepage upcoming events", () => {
  it("shows exactly the three nearest events, not older or later events", () => {
    expect(upcomingEvents([
      event("later", "2026-12-20"), event("third", "2026-12-03"),
      event("past", "2026-11-27"), event("first", "2026-11-28"), event("second", "2026-11-30"),
    ], now).map((item) => item.id)).toEqual(["first", "second", "third"]);
  });
  it("uses the next weekly meeting once and hides completed series", () => {
    const course = { ...event("series", "2026-11-09"), eventType: "course" as const, recurrenceWeekday: 1, endDate: "2027-01-09" };
    expect(upcomingEvents([course], now).map((item) => item.date)).toEqual(["2026-11-30"]);
    expect(upcomingEvents([{ ...course, endDate: "2026-11-23" }], now)).toEqual([]);
  });
});
describe("events whose registration has not opened yet", () => {
  it("appear right after the nearest event even when their date is later", () => {
    const list = [event("first", "2026-11-28"), event("second", "2026-11-30"), { ...event("soon", "2027-02-01"), registrationStatus: "not_open" as const }];
    expect(placeUnopenedAfterNearest(list).map((item) => item.id)).toEqual(["first", "soon", "second"]);
    expect(upcomingEvents(list, now).map((item) => item.id)).toEqual(["first", "soon", "second"]);
  });
  it("keeps the date order when every event is open or none is", () => {
    const open = [event("first", "2026-11-28"), event("second", "2026-11-30")];
    expect(placeUnopenedAfterNearest(open)).toEqual(open);
    const unopened = open.map((item) => ({ ...item, registrationStatus: "not_open" as const }));
    expect(placeUnopenedAfterNearest(unopened)).toEqual(unopened);
  });
  it("places an event with no date yet right after the nearest event", () => {
    const list = [event("first", "2026-11-28"), event("second", "2026-11-30"), { ...event("undated", "2099-12-31"), dateTbd: true }];
    expect(upcomingEvents(list, now).map((item) => item.id)).toEqual(["first", "undated", "second"]);
  });
});

import { format } from "date-fns";
import type { EventItem } from "@/data/events";
import { eventOccurrenceDates } from "./eventSeries";

export function upcomingEvents(events: EventItem[], now = new Date()): EventItem[] {
  const today = format(now, "yyyy-MM-dd");
  return events.flatMap((event) => {
    if (event.eventType === "course") {
      const next = eventOccurrenceDates(event).find((date) => date >= today);
      return next ? [{ ...event, date: next }] : [];
    }
    return (event.endDate ?? event.date) >= today ? [event] : [];
  }).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
}
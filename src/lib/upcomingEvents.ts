import { format } from "date-fns";
import type { EventItem } from "@/data/events";
import { eventOccurrenceDates } from "./eventSeries";

const waiting = (e: EventItem) => e.registrationStatus === "not_open" || e.dateTbd === true;

/** Events whose registration has not opened yet, or that have no date yet, sit right after the nearest event, whatever their date. */
export function placeUnopenedAfterNearest<T extends EventItem>(sorted: T[]): T[] {
  const unopened = sorted.filter(waiting);
  const rest = sorted.filter((e) => !waiting(e));
  if (!unopened.length || !rest.length) return sorted;
  return [rest[0], ...unopened, ...rest.slice(1)];
}

export function upcomingEvents(events: EventItem[], now = new Date()): EventItem[] {
  const today = format(now, "yyyy-MM-dd");
  return placeUnopenedAfterNearest(events.flatMap((event) => {
    if (event.eventType === "course") {
      const next = eventOccurrenceDates(event).find((date) => date >= today);
      return next ? [{ ...event, date: next }] : [];
    }
    return (event.endDate ?? event.date) >= today ? [event] : [];
  }).sort((a, b) => a.date.localeCompare(b.date))).slice(0, 3);
}
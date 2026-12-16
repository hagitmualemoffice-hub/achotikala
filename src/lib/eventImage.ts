import type { CSSProperties } from "react";
import type { EventItem } from "@/data/events";

/** Crop chosen in administration, applied to an <img> that fills its frame. */
export function eventImageStyle(ps?: EventItem["posterStyle"] | null): CSSProperties | undefined {
  if (!ps) return undefined;
  const x = ps.positionX ?? 50;
  const y = ps.positionY ?? 50;
  const scale = (ps.scale ?? 100) / 100;
  return {
    objectFit: ps.objectFit ?? "cover",
    objectPosition: `${x}% ${y}%`,
    ...(scale !== 1 && { transform: `scale(${scale})`, transformOrigin: `${x}% ${y}%` }),
  };
}

/** Save-the-date posters keep their own full-card crop; other events crop the card image. */
export const cardImageStyle = (event: EventItem) =>
  event.eventType === "save_the_date" ? undefined : eventImageStyle(event.posterStyle);

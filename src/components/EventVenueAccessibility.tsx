import { Accessibility } from "lucide-react";

/** Only an explicit venue confirmation may produce an accessibility claim. */
export default function EventVenueAccessibility({ accessible }: { accessible?: boolean }) {
  if (accessible !== true) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-accent px-2.5 py-1 text-xs font-medium text-primary">
      <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
      מקום נגיש
    </span>
  );
}
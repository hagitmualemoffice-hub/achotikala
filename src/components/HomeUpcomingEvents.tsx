import { Link } from "react-router-dom";
import { CalendarDays, MapPin, ArrowLeft } from "lucide-react";
import { format, parseISO } from "date-fns";
import { he } from "date-fns/locale";
import { useEvents } from "@/hooks/useEvents";
import { upcomingEvents } from "@/lib/upcomingEvents";
import { Button } from "@/components/ui/button";

export default function HomeUpcomingEvents() {
  const events = upcomingEvents(useEvents());
  return (
    <section id="upcoming-events" className="w-full py-14 md:py-16 px-[42px] md:px-6 bg-accent/30" dir="rtl">
      <div className="w-full md:w-[min(1000px,72%)] mx-auto">
        <h2 className="text-foreground text-[1.75rem] md:text-5xl font-light leading-tight mb-6 md:mb-10">אירועים קרובים</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {events.map((event) => (
            <Link key={event.id} to={`/events#event-${event.id}`} className="group min-w-0 overflow-hidden rounded-lg border border-border bg-card flex flex-col text-right transition-colors hover:border-primary">
              {event.image && <img src={event.image} alt={event.title} loading="lazy" className="w-full aspect-[4/3] object-cover" />}
              <div className="p-5 flex flex-col flex-1 gap-3">
                {event.eventType === "course" && <span className="text-xs text-primary">{event.tag || "סדרת מפגשים"}</span>}
                <h3 className="text-lg font-medium text-foreground leading-snug whitespace-pre-line group-hover:text-primary">{event.title}</h3>
                <p className="flex items-start gap-2 text-sm text-muted-foreground"><CalendarDays className="w-4 h-4 shrink-0 mt-0.5" /><span>{format(parseISO(event.date), "EEEE, d.M", { locale: he })}{event.eventType !== "course" && event.endDate && event.endDate !== event.date ? ` – ${format(parseISO(event.endDate), "d.M")}` : ""}{event.time ? ` · ${event.time}` : ""}</span></p>
                {(event.city || event.location) && <p className="flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /><span>{event.city || event.location}</span></p>}
                <span className="mt-auto pt-2 text-sm text-primary flex items-center gap-2">לכל הפרטים <ArrowLeft className="w-4 h-4" /></span>
              </div>
            </Link>
          ))}
        </div>
        {!events.length && <p className="text-muted-foreground">מפגשים חדשים יופיעו כאן בקרוב.</p>}
        <div className="mt-8 flex justify-center"><Button asChild size="lg"><Link to="/events">לכל האירועים <ArrowLeft /></Link></Button></div>
      </div>
    </section>
  );
}
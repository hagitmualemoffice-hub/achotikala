import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useEvents } from "@/hooks/useEvents";
import { upcomingEvents } from "@/lib/upcomingEvents";
import { Button } from "@/components/ui/button";
import type { EventItem } from "@/data/events";
import EventCard from "@/components/EventCard";
import EventDetailsDialog from "@/components/EventDetailsDialog";

export default function HomeUpcomingEvents() {
  const events = upcomingEvents(useEvents());
  const [openEvent, setOpenEvent] = useState<EventItem | null>(null);
  return (
    <section id="upcoming-events" className="w-full py-14 md:py-16 px-[42px] md:px-6 bg-accent/30" dir="rtl">
      <div className="w-full max-w-5xl mx-auto">
        <h2 className="text-foreground text-[1.75rem] md:text-5xl font-light leading-tight mb-6 md:mb-10">אירועים קרובים</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onOpen={setOpenEvent} homepage />
          ))}
        </div>
        {!events.length && <p className="text-muted-foreground">מפגשים חדשים יופיעו כאן בקרוב.</p>}
        <div className="mt-8 flex justify-center"><Button asChild size="lg"><Link to="/events">לכל האירועים <ArrowLeft /></Link></Button></div>
      </div>
      <EventDetailsDialog event={openEvent} onClose={() => setOpenEvent(null)} />
    </section>
  );
}
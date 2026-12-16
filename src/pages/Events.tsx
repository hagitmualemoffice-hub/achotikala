import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar as CalendarIcon, ArrowLeft } from "lucide-react";
import { format, isSameDay, parseISO, startOfMonth, subMonths } from "date-fns";
import { he } from "date-fns/locale";
import SiteHeader from "@/components/SiteHeader";
import logo from "@/assets/logo-achoti-kala.png";
import MobileBottomNav from "@/components/MobileBottomNav";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { EventItem } from "@/data/events";
import { useEvents } from "@/hooks/useEvents";
import { cn } from "@/lib/utils";
import EventCard from "@/components/EventCard";
import EventDetailsDialog from "@/components/EventDetailsDialog";
import { eventOccurrenceDates } from "@/lib/eventSeries";
import { placeUnopenedAfterNearest } from "@/lib/upcomingEvents";

const Events = () => {
  const [month, setMonth] = useState<Date>(startOfMonth(new Date()));
  const [selected, setSelected] = useState<Date | undefined>(undefined);
  const [openEvent, setOpenEvent] = useState<EventItem | null>(null);
  const [showAllPast, setShowAllPast] = useState(false);
  const events = useEvents(true);
  const now = useMemo(() => new Date(), []);

  const eventEnd = (e: EventItem) => {
    const d = new Date(e.endDate ?? e.date);
    d.setHours(23, 59, 59, 999);
    return d;
  };

  const eventCountByDay = useMemo(() => {
    const counts = new Map<string, number>();
    for (const event of events) {
      for (const date of eventOccurrenceDates(event)) {
        counts.set(date, (counts.get(date) ?? 0) + 1);
      }
    }
    return counts;
  }, [events]);

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => a.date.localeCompare(b.date)),
    [events],
  );

  const futureEvents = useMemo(
    () => sortedEvents.filter((e) => eventEnd(e) >= now),
    [sortedEvents, now],
  );

  const pastEvents = useMemo(
    () => sortedEvents.filter((e) => eventEnd(e) < now).sort((a, b) => b.date.localeCompare(a.date)),
    [sortedEvents, now],
  );
  const [kind, setKind] = useState<"all" | "events" | "series">("all");
  const courses = kind === "events" ? [] : futureEvents.filter((e) => e.eventType === "course");
  const upcoming = kind === "series" ? [] : placeUnopenedAfterNearest(futureEvents.filter((e) => e.eventType !== "course"));
  /* one mixed list: regular events first (registration matters most), series after them */
  const upcomingList = useMemo(() => [...upcoming, ...courses], [upcoming, courses]);

  const oneMonthAgo = useMemo(() => subMonths(now, 1), [now]);
  const pastShown = Math.max(0, 10 - courses.length - upcoming.length);
  const recentPastEvents = useMemo(() => pastEvents.slice(0, pastShown), [pastEvents, pastShown]);
  const olderPastEvents = useMemo(() => pastEvents.slice(pastShown), [pastEvents, pastShown]);

  /* arriving from global search: /events#event-<id> */
  useEffect(() => {
    if (!events.length) return;
    const hash = window.location.hash;
    if (!hash.startsWith("#event-")) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [events]);

  const selectedDateEvents = useMemo(() => {
    if (!selected) return null;
    return sortedEvents.filter((e) => eventOccurrenceDates(e).some((date) => isSameDay(parseISO(date), selected)));
  }, [sortedEvents, selected]);

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-0" dir="rtl">
      <div className="hidden lg:block">
        <SiteHeader />
      </div>

      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white shadow-sm">
        <div className="flex items-center justify-center px-5 py-3">
          <Link to="/" aria-label="אחותי כלה - דף הבית">
            <img src={logo} alt="אחותי כלה" className="h-7 w-auto" />
          </Link>
        </div>
      </header>

      <div className="h-12 md:h-0" />

      {/* Hero */}
      <section className="pt-24 md:pt-32 pb-6 md:pb-8 bg-gradient-to-b from-accent/50 to-background">
        <div className="max-w-6xl mx-auto px-6 md:px-10 text-right">
          <h1 className="text-2xl md:text-4xl font-light text-foreground leading-tight">
            הזדמנויות להיפגש,{" "}
            <span className="font-semibold text-primary">להתחבר</span> ולנשום ביחד
          </h1>
          <p className="mt-2 text-sm md:text-base text-foreground/70 font-light">
            מעכשיו, כל האירועים במקום אחד.
          </p>
        </div>
      </section>



      <div className="max-w-6xl mx-auto px-6 md:px-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10">
          {/* Events list */}
          <div>
            {selected && (
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg md:text-xl font-semibold text-foreground">
                  אירועים ב-{format(selected, "d בMMMM", { locale: he })}
                </h2>
                <button
                  onClick={() => setSelected(undefined)}
                  className="text-xs text-primary hover:underline"
                >
                  הצגת כל האירועים
                </button>
              </div>
            )}


            {selected ? (
              selectedDateEvents && selectedDateEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {selectedDateEvents.map((event) => (
                    <EventCard key={event.id} event={event} onOpen={setOpenEvent} />
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-border p-10 text-center bg-muted/30">
                  <CalendarIcon className="h-10 w-10 text-primary/40 mx-auto" />
                  <p className="mt-3 text-foreground/70 font-light">
                    אין אירועים בתאריך שנבחר.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-12">
                <div className="flex flex-wrap gap-2 -mb-6">
                  {([["all", "הכל"], ["events", "אירועים"], ["series", "סדרות חורף"]] as const).map(([k, label]) => (
                    <button key={k} onClick={() => setKind(k)} className={cn("rounded-full px-4 py-1.5 text-sm border transition-colors", kind === k ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground/70 border-border hover:border-primary")}>{label}</button>
                  ))}
                </div>
                {upcomingList.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {upcomingList.map((event) => (
                      <EventCard key={event.id} event={event} onOpen={setOpenEvent} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-3xl border border-dashed border-border p-10 text-center bg-muted/30">
                    <CalendarIcon className="h-10 w-10 text-primary/40 mx-auto" />
                    <p className="mt-3 text-foreground/70 font-light">
                      אין אירועים קרובים. בקרוב נעדכן באירועים חדשים.
                    </p>
                  </div>
                )}

                {/* Past events */}
                {pastEvents.length > 0 && (
                  <div>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-sm text-muted-foreground">אירועים קודמים</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {recentPastEvents.map((event) => (
                        <EventCard key={event.id} event={event} onOpen={setOpenEvent} />
                      ))}
                      {showAllPast && olderPastEvents.map((event) => (
                        <EventCard key={event.id} event={event} onOpen={setOpenEvent} />
                      ))}
                    </div>
                    {olderPastEvents.length > 0 && !showAllPast && (
                      <div className="mt-8 text-center">
                        <Button
                          variant="outline"
                          onClick={() => setShowAllPast(true)}
                        >
                          לראות את כל האירועים
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Calendar sidebar */}
          <aside className="lg:sticky lg:top-28 self-start">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
              <div className="flex items-center gap-2 mb-3 text-foreground">
                <CalendarIcon className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">לוח שנה</h3>
              </div>
              <Calendar
                mode="single"
                locale={he}
                dir="rtl"
                month={month}
                onMonthChange={setMonth}
                selected={selected}
                onSelect={setSelected}
                components={{
                  DayContent: ({ date }) => {
                    const key = format(date, "yyyy-MM-dd");
                    const count = eventCountByDay.get(key) ?? 0;
                    const isSelected = selected ? format(selected, "yyyy-MM-dd") === key : false;
                    return (
                      <>
                        {date.getDate()}
                        {count > 0 && (
                          <span className="pointer-events-none absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-[3px]">
                            {Array.from({ length: Math.min(count, 3) }).map((_, i) => (
                              <span
                                key={i}
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  isSelected ? "bg-background" : "bg-primary",
                                )}
                              />
                            ))}
                          </span>
                        )}
                      </>
                    );
                  },
                }}
                className={cn("p-0 pointer-events-auto")}
              />
              <div className="mt-4 pt-4 border-t border-border flex items-center gap-2 text-xs text-foreground/60">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                נקודה לכל אירוע
              </div>
            </div>


            <div className="mt-5 rounded-3xl bg-gradient-to-br from-primary/10 to-accent p-5 text-right">
              <h4 className="text-sm font-semibold text-foreground">רוצה שנעדכן אותך?</h4>
              <p className="mt-2 text-xs text-foreground/70 font-light leading-relaxed">
                הצטרפי לרשימת התפוצה ותקבלי הזמנות לאירועים הקרובים.
              </p>
              <Link
                to="/#about"
                className="mt-4 inline-flex items-center gap-1 text-primary text-xs font-medium hover:underline"
              >
                לפרטים נוספים <ArrowLeft className="h-3 w-3" />
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <EventDetailsDialog event={openEvent} onClose={() => setOpenEvent(null)} />
      <MobileBottomNav />
    </div>
  );
};

export default Events;

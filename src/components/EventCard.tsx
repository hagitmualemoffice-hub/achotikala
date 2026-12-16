import { Calendar as CalendarIcon, MapPin, Ticket, ArrowLeft, Sparkles, Utensils } from "lucide-react";
import { format, parseISO } from "date-fns";
import { he } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EventItem } from "@/data/events";
import { cn } from "@/lib/utils";
import RegistrationButton from "@/components/EventRegistrationButton";
import { seriesSchedule } from "@/lib/eventSeries";
import EventVenueAccessibility from "@/components/EventVenueAccessibility";
import { plainEventText } from "@/lib/eventText";
import { cardImageStyle } from "@/lib/eventImage";
import { DATE_TBD_LABEL } from "@/lib/eventDate";

const OpensSoonChip = ({ className }: { className?: string }) => (
  <span className={cn("inline-block px-3 py-1 rounded-full bg-background/95 text-primary border border-primary/30 text-xs font-semibold shadow-sm", className)}>ייפתח בקרוב</span>
);

const openFromCard = (e: React.MouseEvent, open: () => void) => {
  if ((e.target as HTMLElement).closest("a,button")) return;
  open();
};

const EventCard = ({ event, onOpen, homepage = false }: { event: EventItem; onOpen: (e: EventItem) => void; homepage?: boolean }) => {
  const d = parseISO(event.date);
  const weekday = format(d, "EEEE", { locale: he });
  const isSaveTheDate = event.eventType === "save_the_date";
  const isPoster = isSaveTheDate && !!event.image && !homepage;
  const opensSoon = event.registrationStatus === "not_open";
  const dateTbd = event.dateTbd === true;
  const compactCard = event.cardCompact === true;
  const imageStyle = cardImageStyle(event);
  const cardText = compactCard ? (event.cardSummary ?? "") : plainEventText(event.description);
  // Default early-price deadline: midnight (00:00) of the day before the event
  const defaultDeadline = new Date(d);
  defaultDeadline.setDate(defaultDeadline.getDate() - 1);
  defaultDeadline.setHours(0, 0, 0, 0);
  const deadline = event.earlyPriceDeadline ? parseISO(event.earlyPriceDeadline) : defaultDeadline;
  const earlyStillValid = event.earlyPrice != null && deadline >= new Date();

  if (event.eventType === "course" && !homepage) {
    return <article id={`event-${event.id}`} onClick={(e) => openFromCard(e, () => onOpen(event))} className="group cursor-pointer rounded-lg overflow-hidden border border-border bg-card flex flex-col" dir="rtl">
      {event.image && <div className="relative h-44 md:h-48 shrink-0 overflow-hidden bg-accent"><img src={event.image} alt={event.title} style={imageStyle} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />{opensSoon && <OpensSoonChip className="absolute top-3 left-3" />}</div>}
      <div className="p-5 flex flex-col flex-1 gap-3">
        {opensSoon && !event.image && <OpensSoonChip className="self-start" />}
        {!homepage && <Badge variant="secondary" className="self-start">{event.tag || "סדרת מפגשים"}</Badge>}
        <h3 className="text-xl md:text-2xl font-semibold leading-snug text-foreground">{homepage ? event.title.split(/סדרות? חורף/)[0].trim() : event.title}</h3>
        {event.instructor && <p className="text-sm text-muted-foreground">עם {event.instructor}</p>}
        <p className="font-medium text-primary text-sm">{seriesSchedule(event)}</p>
        <p className="text-sm text-muted-foreground">{dateTbd ? DATE_TBD_LABEL : <>{format(d, "d.M.yy")}{event.endDate ? ` – ${format(parseISO(event.endDate), "d.M.yy")}` : ""}</>}</p>
        {!compactCard && <p className="text-sm">{event.location}{event.city ? ` · ${event.city}` : ""}</p>}
        {!compactCard && <EventVenueAccessibility accessible={event.venueAccessible} />}
        {cardText && <p className={cn("text-sm text-muted-foreground", compactCard ? "whitespace-pre-line" : "line-clamp-2")}>{cardText}</p>}
        <Button variant="link" className="self-start p-0 h-auto" onClick={() => onOpen(event)}>כל מפגשי הסדרה <ArrowLeft className="h-3 w-3" /></Button>
        {homepage && !compactCard && (event.earlyPrice != null || event.regularPrice != null) && <div className="grid grid-cols-2 gap-2 mt-auto pt-3">
          {event.earlyPrice != null && <div className="rounded-xl border border-primary/30 bg-accent p-3 text-center"><p className="text-[11px] text-muted-foreground">רישום מוקדם</p><p className="text-lg font-semibold text-primary">₪{event.earlyPrice}</p></div>}
          {event.regularPrice != null && <div className="rounded-xl border border-border bg-muted/30 p-3 text-center"><p className="text-[11px] text-muted-foreground">רישום רגיל</p><p className="text-lg font-semibold text-foreground">₪{event.regularPrice}</p></div>}
        </div>}
        {!homepage && !compactCard && <div className="mt-auto pt-2"><RegistrationButton event={event} /></div>}
      </div>
    </article>;
  }


  if (isPoster) {
    const dateLabel = dateTbd ? DATE_TBD_LABEL : event.endDate && event.endDate !== event.date
      ? `${format(d, "d בMMMM", { locale: he })} – ${format(parseISO(event.endDate), "d בMMMM yyyy", { locale: he })}`
      : `${weekday}, ${format(d, "d בMMMM yyyy", { locale: he })}`;
    const ps = event.posterStyle ?? {};
    const objectFit = ps.objectFit ?? "cover";
    const posX = ps.positionX ?? 50;
    const posY = ps.positionY ?? 50;
    const scale = (ps.scale ?? 100) / 100;
    const bgSize = objectFit === "contain"
      ? `${scale * 100}% auto`
      : scale === 1 ? "cover" : `${scale * 100}% auto`;
    const compact = (ps as { compact?: boolean }).compact === true;
    return (
      <article
        id={`event-${event.id}`}
        onClick={(e) => openFromCard(e, () => onOpen(event))}
        className={cn(
          "group relative cursor-pointer rounded-[2rem] overflow-hidden border border-primary/20 shadow-[var(--shadow-card)] flex flex-col",
          compact
            ? "min-h-[560px] md:min-h-[640px]"
            : "md:col-span-2 min-h-[420px] md:min-h-[520px]",
        )}
        dir="rtl"
      >
        {/* Background image covering the whole card */}
        <div
          className="absolute inset-0 w-full h-full bg-background"
          style={{
            backgroundImage: `url(${event.image})`,
            backgroundSize: bgSize,
            backgroundPosition: `${posX}% ${posY}%`,
            backgroundRepeat: "no-repeat",
          }}
          aria-hidden="true"
        />
        {/* Vignette only for wide teaser cards; compact day-cards show image as-is */}
        {!compact && (
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-transparent to-background/30 pointer-events-none" aria-hidden="true" />
        )}

        {/* Top ribbon: date */}
        {event.venueAccessible === true && <div className="relative z-10 px-5 pt-4"><EventVenueAccessibility accessible={event.venueAccessible} /></div>}
        <div className="relative z-10 px-5 pt-5 pb-3 flex items-center justify-end">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur text-xs md:text-sm font-medium text-foreground">
            <CalendarIcon className="h-4 w-4 text-primary" />
            <span>{dateLabel}{event.hebrewDate ? ` · ${event.hebrewDate}` : ""}</span>
          </div>
        </div>

        {/* Spacer pushes caption to bottom */}
        <div className="flex-1" />

        {/* Bottom CTA */}
        {compact ? (
          <div className="relative z-10 p-6">
            {event.registration?.url ? (
              <a
                href={event.registration.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-[hsl(var(--primary-glow))] transition-colors"
              >
                <Ticket className="h-4 w-4" />
                נפתח להרשמה
              </a>
            ) : (
              <p className="text-sm text-foreground/80 bg-background/70 backdrop-blur rounded-xl px-4 py-3 text-center">
                שמרו את התאריך ביומן 💌 · פרטים מלאים והרשמה יעלו בקרוב
              </p>
            )}
          </div>
        ) : (
          <div className="relative z-10 px-6 pb-6 flex justify-center">
            {event.registration?.url ? (
              <a
                href={event.registration.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-primary-foreground text-sm md:text-base font-medium shadow-lg hover:bg-[hsl(var(--primary-glow))] transition-colors"
              >
                <Ticket className="h-4 w-4" />
                נפתח להרשמה
              </a>
            ) : (
              <p className="text-sm text-foreground/80 bg-background/70 backdrop-blur rounded-full px-4 py-2 inline-block">
                שמרו את התאריך ביומן 💌 · פרטים מלאים והרשמה יעלו בקרוב
              </p>
            )}
          </div>
        )}

      </article>
    );
  }


  return (
    <article id={`event-${event.id}`} onClick={(e) => openFromCard(e, () => onOpen(event))} className="group cursor-pointer bg-card rounded-3xl overflow-hidden border border-border shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-card)] transition-all duration-300 flex flex-col">
      {/* Image / header */}
      <div className="relative h-44 md:h-48 overflow-hidden bg-accent">
        {event.image ? (
          <img
            src={event.image}
            alt={event.title}
            loading="lazy"
            style={imageStyle}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-primary/40">
            <Sparkles className="h-14 w-14" />
          </div>
        )}
        {!homepage && (event.eventType as string) === "course" && (
          <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-sm">
            סדרת חורף
          </div>
        )}
        {(isSaveTheDate || opensSoon) && (
          <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            {isSaveTheDate && (
              <span className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold tracking-wide shadow-sm">
                SAVE THE DATE
              </span>
            )}
            {opensSoon && <OpensSoonChip />}
          </div>
        )}
        {event.partnerLogo && (() => {
          const isMecholelot = event.partnerLogo.url.includes("mecholelot-kehila");
          return (
            <div
              className={
                isMecholelot
                  ? "absolute top-1.5 right-1.5 px-2.5 py-1.5 rounded-full bg-background/95 backdrop-blur shadow-sm flex items-center"
                  : "absolute top-1 right-1 px-1 py-0.5 rounded-lg bg-background/95 backdrop-blur shadow-sm flex items-center"
              }
            >
              <img
                src={event.partnerLogo.url}
                alt={event.partnerLogo.alt}
                className={
                  isMecholelot
                    ? "h-1.5 md:h-2 w-auto object-contain"
                    : "h-12 md:h-14 w-auto object-contain"
                }
                loading="lazy"
              />
            </div>
          );
        })()}
      </div>

      <div className="p-6 flex flex-col flex-1 text-right" dir="rtl">
        <h3 className={cn("text-xl md:text-2xl font-semibold text-foreground leading-snug whitespace-pre-line", homepage && "md:min-h-[66px]")}>
          {homepage ? event.title.split(/סדרות? חורף/)[0].trim() : event.title}
        </h3>
        {(cardText || homepage) && (
          <p className={cn("mt-3 text-sm text-foreground/70 font-light leading-relaxed", compactCard ? "whitespace-pre-line" : "line-clamp-2", homepage && "md:min-h-[46px]")}>
            {event.eventType === "course" && event.instructor ? `עם ${event.instructor} · ` : ""}{cardText}
          </p>
        )}
        <span className="mt-2 text-xs font-medium text-primary">{event.eventType === "course" ? "כל מפגשי הסדרה ←" : "לכל הפרטים ←"}</span>

        <div className={cn("mt-5 space-y-2.5 text-sm text-foreground/75", homepage && "md:min-h-[100px]")}>
          <div className="flex items-start gap-2">
            <CalendarIcon className="h-4 w-4 text-primary shrink-0" />
            {dateTbd ? (
              <span>{DATE_TBD_LABEL}</span>
            ) : event.eventType === "course" ? (
              <span><span className="block font-medium text-primary">{seriesSchedule(event)}</span>{format(d, "d.M.yy")}{event.endDate ? ` – ${format(parseISO(event.endDate), "d.M.yy")}` : ""}</span>
            ) : event.endDate && event.endDate !== event.date ? (
              <span>
                {format(d, "d בMMMM", { locale: he })} – {format(parseISO(event.endDate), "d בMMMM yyyy", { locale: he })}
                {event.hebrewDate ? ` · ${event.hebrewDate}` : ""}
                {!isSaveTheDate && event.time ? ` | ${event.time}\u00a0` : ""}
              </span>
            ) : (
              <span>
                {weekday}, {format(d, "d בMMMM yyyy", { locale: he })}
                {event.hebrewDate ? ` · ${event.hebrewDate}` : ""}
                {!isSaveTheDate && event.time ? ` | ${event.time}\u00a0` : ""}
              </span>
            )}
          </div>
          {!isSaveTheDate && !compactCard && event.location && (
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>
                {event.location}
                {event.city ? ` · ${event.city}` : ""}
              </span>
            </div>
          )}
          {!isSaveTheDate && !compactCard && event.menu && (
            <div className="flex items-start gap-2">
              <Utensils className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>{event.menu}</span>
            </div>
          )}
          {!compactCard && <EventVenueAccessibility accessible={event.venueAccessible} />}
        </div>

        {isSaveTheDate ? (
          <div className="mt-6 rounded-xl border border-dashed border-primary/30 bg-accent/40 p-4 text-center text-sm text-foreground/70">
            פרטים והרשמה בקרוב — שמרו את התאריך ביומן 💌
          </div>
        ) : (
          <>
            {!compactCard && <div className={cn("grid grid-cols-2 gap-2 items-stretch", homepage ? "mt-auto pt-5" : "mt-5")}>
              {event.earlyPrice != null ? (
                <div
                  className={cn(
                    "rounded-xl p-3 text-center border h-full min-h-[88px] flex flex-col justify-center items-center",
                    homepage && "h-[100px] justify-start pt-4",
                    earlyStillValid
                      ? "border-primary/30 bg-accent"
                      : "border-border bg-muted/40 opacity-60",
                  )}
                >
                  <div className="text-[11px] font-medium text-foreground/60">רישום מוקדם</div>
                  <div className="mt-0.5 text-lg font-semibold text-primary">₪{event.earlyPrice}</div>
                  <div className="mt-1 text-[10px] text-foreground/50 leading-tight line-clamp-1">
                    עד חצות, {format(deadline, "EEEE d בMMMM", { locale: he })}
                  </div>
                </div>
              ) : (
                <div className={cn("rounded-xl p-3 text-center border border-dashed border-border/60 bg-muted/10 h-full min-h-[88px] flex flex-col justify-center items-center text-foreground/40", homepage && "h-[100px] justify-start pt-4")}>
                  <div className="text-[11px] font-medium">רישום מוקדם</div>
                  <div className={cn("mt-0.5 text-sm", homepage && "text-lg")}>—</div>
                </div>
              )}
              {event.regularPrice != null ? (
                <div className={cn("rounded-xl p-3 text-center border border-border bg-muted/30 h-full min-h-[88px] flex flex-col justify-center items-center", homepage && "h-[100px] justify-start pt-4")}>
                  <div className="text-[11px] font-medium text-foreground/60">רישום רגיל</div>
                  <div className="mt-0.5 text-lg font-semibold text-foreground">₪{event.regularPrice}</div>
                </div>
              ) : (
                <div className={cn("rounded-xl p-3 text-center border border-dashed border-border/60 bg-muted/10 h-full min-h-[88px] flex flex-col justify-center items-center text-foreground/40", homepage && "h-[100px] justify-start pt-4")}>
                  <div className="text-[11px] font-medium">רישום רגיל</div>
                  <div className={cn("mt-0.5 text-sm", homepage && "text-lg")}>—</div>
                </div>
              )}
            </div>}

            {!homepage && !compactCard && <div className="mt-auto pt-4">
              <RegistrationButton event={event} />
            </div>}
          </>
        )}
      </div>
    </article>
  );
};

export default EventCard;

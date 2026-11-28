import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ContactPopup from "@/components/ContactPopup";
import HomeNeedDialog from "@/components/HomeNeedDialog";
import {
  additionalHomeNeeds,
  featuredHomeNeeds,
  type HomeNeed,
} from "@/data/homeNeeds";

function NeedCard({ need, onOpen }: { need: HomeNeed; onOpen: (need: HomeNeed) => void }) {
  const Icon = need.icon;
  return (
    <button
      type="button"
      onClick={() => onOpen(need)}
      className={cn(
        "group relative flex h-full flex-col items-stretch text-right overflow-hidden",
        "rounded-2xl md:rounded-3xl border border-primary/5 bg-gradient-to-b from-card to-[hsl(var(--accent)/0.35)]",
        "px-6 md:px-7 pt-8 md:pt-9 pb-6 md:pb-7",
        "shadow-[0_15px_45px_-15px_hsl(0_0%_0%_/_0.12)]",
        "transition-all duration-500 ease-out",
        "hover:-translate-y-1.5 hover:shadow-[0_25px_60px_-15px_hsl(var(--primary)/0.28)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "animate-in fade-in-0 slide-in-from-bottom-4 duration-500 motion-reduce:animate-none",
      )}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 right-8 h-1 w-12 bg-gradient-to-l from-primary to-[hsl(var(--primary-glow))] rounded-b-full"
      />
      <span
        aria-hidden="true"
        className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-accent text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground"
      >
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="text-foreground text-lg md:text-xl font-bold leading-snug mb-2">
        {need.needTitle}
      </h3>
      <p className="text-foreground/75 text-sm font-light leading-relaxed mb-5">
        {need.needDescription}
      </p>
      <span className="mt-auto w-full border-t border-border/60 pt-3">
        <span className="flex items-end justify-between gap-3">
          <span className="text-xs md:text-sm font-medium text-primary/90 leading-snug">
            {need.initiative}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs md:text-sm font-medium text-primary transition-all duration-300 group-hover:gap-2">
            {need.cta}
            <ArrowLeft className="h-4 w-4" />
          </span>
        </span>
      </span>
    </button>
  );
}

export default function HomeNeedsStrip() {
  const [expanded, setExpanded] = useState(false);
  const [activeNeed, setActiveNeed] = useState<HomeNeed | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const openNeed = (need: HomeNeed) => {
    setActiveNeed(need);
    setDialogOpen(true);
  };

  const visibleNeeds = expanded
    ? [...featuredHomeNeeds, ...additionalHomeNeeds]
    : featuredHomeNeeds;

  return (
    <section
      id="home-needs"
      className="w-full py-14 md:py-16 px-[42px] md:px-6 bg-background"
      dir="rtl"
    >
      <div className="w-full max-w-5xl mx-auto">
        <div className="text-right mb-8 md:mb-10">
          <h2 className="text-foreground text-[1.75rem] md:text-5xl font-light leading-tight mb-2 md:mb-3">
            מה את צריכה היום?
          </h2>
          <p className="text-foreground/80 text-sm md:text-lg font-light">
            מגוון יוזמות, קהילות ומענים שנולדו מתוך החיים שלנו, ונוצרו במיוחד בשבילך.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5 items-stretch">
          {visibleNeeds.map((need) => (
            <NeedCard key={need.id} need={need} onOpen={openNeed} />
          ))}
        </div>

        {additionalHomeNeeds.length > 0 && (
          <div className="mt-8 flex justify-center">
            <Button
              type="button"
              size="lg"
              variant={expanded ? "outline" : "default"}
              className="rounded-full px-8"
              onClick={() => setExpanded((previous) => !previous)}
            >
              {expanded ? "הציגי פחות" : "לכל המענים שלנו"}
              {!expanded && <ArrowLeft className="ms-2 h-4 w-4" />}
            </Button>
          </div>
        )}

        {expanded && (
          <div className="mt-10 md:mt-12 animate-in fade-in-0 slide-in-from-bottom-6 duration-700 motion-reduce:animate-none">
            <div className="rounded-3xl border border-primary/5 bg-accent/50 px-6 md:px-12 py-8 md:py-10 text-center">
              <h3 className="text-foreground text-xl md:text-3xl font-light leading-tight mb-3">
                יש משהו שאת צריכה ולא מצאת כאן?
              </h3>
              <p className="mx-auto max-w-xl text-foreground/80 text-sm md:text-base font-light leading-relaxed mb-6">
                אחותי כלה צומחת מתוך הצרכים, הרעיונות והחלומות של הנשים שבה. נשמח לשמוע מה חסר
                לך ואולי ליצור אותו יחד.
              </p>
              <Button
                type="button"
                size="lg"
                className="rounded-full px-8"
                onClick={() => setContactOpen(true)}
              >
                ספרי לנו
              </Button>
            </div>
          </div>
        )}
      </div>

      <HomeNeedDialog need={activeNeed} open={dialogOpen} onClose={() => setDialogOpen(false)} />
      <ContactPopup open={contactOpen} onOpenChange={setContactOpen} defaultTab="general" />
    </section>
  );
}

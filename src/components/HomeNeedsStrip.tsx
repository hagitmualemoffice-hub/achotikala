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

const needTints = ["need-tint-pink", "need-tint-peach", "need-tint-rose", "need-tint-lilac"];

function NeedCard({ need, index, onOpen }: { need: HomeNeed; index: number; onOpen: (need: HomeNeed) => void }) {
  const Icon = need.icon;
  return (
    <Button
      variant="ghost"
      type="button"
      onClick={() => onOpen(need)}
      className={cn(
        "need-card group relative flex h-full flex-col items-stretch text-right whitespace-normal overflow-hidden",
        needTints[index % needTints.length],
        "rounded-2xl md:rounded-3xl border border-primary/5",
        "px-6 md:px-7 pt-8 md:pt-9 pb-6 md:pb-7",
        "[box-shadow:var(--shadow-project)]",
        "transition-all duration-500 ease-out",
        "hover:-translate-y-1.5 hover:[box-shadow:var(--shadow-project-hover)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "animate-in fade-in-0 slide-in-from-bottom-4 duration-500 motion-reduce:animate-none",
      )}
    >
      <span
        aria-hidden="true"
        className="need-card-accent absolute top-0 right-8 h-1 w-12 rounded-b-full"
      />
      <span
        aria-hidden="true"
        className="need-card-icon mb-4 grid h-11 w-11 place-items-center rounded-full transition-colors duration-300"
      >
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="text-foreground text-lg md:text-xl font-bold leading-snug mb-2">
        {need.needTitle}
      </h3>
      <p className="text-foreground/75 text-sm font-light leading-relaxed mb-2">
        {need.needDescription}
      </p>
      <span className="text-xs md:text-sm font-medium text-foreground/70 leading-snug mb-5">
            {need.initiative}
      </span>
      <span className="mt-auto w-full border-t border-border/60 pt-3">
          <span className="need-card-action inline-flex items-center gap-1 text-xs md:text-sm font-medium transition-all duration-300 group-hover:gap-2">
            {need.cta}
            <ArrowLeft className="h-4 w-4" />
          </span>
      </span>
    </Button>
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
          {visibleNeeds.map((need, index) => (
            <NeedCard key={need.id} need={need} index={index} onOpen={openNeed} />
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

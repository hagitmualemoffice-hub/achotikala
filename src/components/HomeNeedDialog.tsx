import { Link } from "react-router-dom";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { Button } from "@/components/ui/button";
import { whatsappUrl, type HomeNeed } from "@/data/homeNeeds";

interface HomeNeedDialogProps {
  need: HomeNeed | null;
  open: boolean;
  onClose: () => void;
}

function NeedAction({ need }: { need: HomeNeed }) {
  const inner = (
    <>
      {need.cta}
      <ArrowLeft className="ms-2 h-4 w-4" />
    </>
  );
  const className = "w-full rounded-full";

  if (need.to) {
    return (
      <Button asChild size="lg" className={className}>
        <Link to={need.to} onClick={undefined}>
          {inner}
        </Link>
      </Button>
    );
  }

  const href =
    need.href ?? (need.contact?.whatsapp ? whatsappUrl(need.contact.whatsapp) : undefined);

  if (!href) return null;

  return (
    <Button asChild size="lg" className={className}>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {inner}
      </a>
    </Button>
  );
}

export default function HomeNeedDialog({ need, open, onClose }: HomeNeedDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      contentClassName="max-w-[680px]"
    >
      {need && (
        <>
          <div className="popup-scroll">
            {need.image && (
              <img
                src={need.image}
                alt={need.imageAlt ?? need.initiative}
                loading="lazy"
                className="w-full h-40 md:h-56 object-cover object-center"
              />
            )}
            <div className="px-6 md:px-8 py-6 md:py-8">
              <p className="text-primary text-xs md:text-sm font-medium mb-2">
                {need.initiative}
              </p>
              <h3 className="text-foreground text-xl md:text-3xl font-light leading-tight mb-4">
                {need.needTitle}
              </h3>
              <p className="text-foreground/90 text-sm md:text-base font-light leading-relaxed mb-3">
                {need.popupIntro}
              </p>
              {need.popupParagraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-foreground/80 text-sm md:text-base font-light leading-relaxed mb-3"
                >
                  {paragraph}
                </p>
              ))}
              {need.popupBullets && need.popupBullets.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {need.popupBullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2 text-sm md:text-base font-light leading-relaxed text-foreground/85"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
              {need.contact && (need.contact.whatsapp || need.contact.email) && (
                <div className="mt-5 rounded-2xl bg-accent/60 px-4 py-4 space-y-2">
                  {need.contact.whatsapp && (
                    <a
                      href={whatsappUrl(need.contact.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-light text-primary hover:underline"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>וואטסאפ: {need.contact.whatsapp}</span>
                    </a>
                  )}
                  {need.contact.email && (
                    <a
                      href={`mailto:${need.contact.email}`}
                      className="flex items-center gap-2 text-sm font-light text-primary hover:underline"
                    >
                      <Mail className="h-4 w-4 shrink-0" />
                      <span>מייל: {need.contact.email}</span>
                    </a>
                  )}
                </div>
              )}
              {need.popupNote && (
                <p className="mt-4 text-xs md:text-sm font-light leading-relaxed text-muted-foreground">
                  {need.popupNote}
                </p>
              )}
            </div>
          </div>
          <div className="popup-footer px-6 py-4 md:px-8">
            <NeedAction need={need} />
          </div>
        </>
      )}
    </ResponsiveDialog>
  );
}

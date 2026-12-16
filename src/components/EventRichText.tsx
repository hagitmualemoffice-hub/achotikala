import { parseEventText } from "@/lib/eventText";
import { cn } from "@/lib/utils";

/** Event description with the bold words and subheadings chosen in administration. */
export default function EventRichText({ text, className }: { text: string; className?: string }) {
  const blocks = parseEventText(text);
  if (!blocks.length) return null;
  return (
    <div className={cn("space-y-3 text-[15px] font-light leading-relaxed text-foreground/85", className)}>
      {blocks.map((block, i) => {
        const content = block.spans.map((span, j) => span.bold ? <strong key={j} className="font-semibold text-foreground">{span.text}</strong> : <span key={j}>{span.text}</span>);
        return block.heading
          ? <h3 key={i} className="pt-1 text-base font-semibold text-foreground">{content}</h3>
          : <p key={i} className="whitespace-pre-line">{content}</p>;
      })}
    </div>
  );
}

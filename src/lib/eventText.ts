/** Event descriptions stay plain text with two light marks: **bold** and a "## " subheading line. */
export type EventTextSpan = { text: string; bold: boolean };
export type EventTextBlock = { heading: boolean; spans: EventTextSpan[] };

const BOLD = /\*\*([^\n]+?)\*\*/g;
const HEADING = /^##\s+(.*)$/;

function spans(text: string): EventTextSpan[] {
  const out: EventTextSpan[] = [];
  let last = 0;
  for (const match of text.matchAll(BOLD)) {
    if (match.index! > last) out.push({ text: text.slice(last, match.index), bold: false });
    out.push({ text: match[1], bold: true });
    last = match.index! + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out;
}

export function parseEventText(text: string): EventTextBlock[] {
  const blocks: EventTextBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    const body = paragraph.join("\n").replace(/^\n+|\n+$/g, "");
    if (body) blocks.push({ heading: false, spans: spans(body) });
    paragraph = [];
  };
  for (const line of (text ?? "").split("\n")) {
    const heading = line.match(HEADING);
    if (heading) {
      flush();
      if (heading[1].trim()) blocks.push({ heading: true, spans: spans(heading[1].trim()) });
    } else paragraph.push(line);
  }
  flush();
  return blocks;
}

/** For places that show the description as plain text: cards, email drafts, search. */
export function plainEventText(text: string): string {
  return (text ?? "").replace(/^##\s+/gm, "").replace(BOLD, "$1");
}

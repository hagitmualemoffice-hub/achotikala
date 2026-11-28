/** Structured, escaped information-email text; stored in the existing draft body. */
export type InformationBlock = { kind: 'paragraph' | 'heading' | 'button'; text: string; href?: string; pink: boolean };

export function informationLink(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

export function informationBlocks(body: string): InformationBlock[] {
  let pink = false;
  return body.split(/\n\s*\n/).flatMap<InformationBlock>(chunk => {
    const text = chunk.trim();
    if (!text) return [];
    if (text === ':::pink') { pink = true; return []; }
    if (text === ':::') { pink = false; return []; }
    const link = text.match(/^\[([^\]\n]+)\]\(([^\s)]+)\)$/);
    const href = link ? informationLink(link[2]) : null;
    if (link && href) return [{ kind: 'button' as const, text: link[1], href, pink }];
    return [{ kind: text.startsWith('## ') ? 'heading' as const : 'paragraph' as const, text: text.replace(/^## /, ''), pink }];
  });
}

const escape = (text: string) => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));

export function informationBodyHtml(body: string, colors: { primary: string; background: string; foreground: string; accent: string }): string {
  const blocks = informationBlocks(body);
  let output = '';
  let inPink = false;
  for (const block of blocks) {
    if (block.pink !== inPink) {
      if (inPink) output += '</td></tr></table>';
      if (block.pink) output += `<table role="presentation" width="100%" style="margin-top:28px;background:${colors.accent};border-radius:12px"><tr><td style="padding:24px 20px">`;
      inPink = block.pink;
    }
    const text = escape(block.text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    if (block.kind === 'button') output += `<table role="presentation" width="100%" style="margin:20px 0"><tr><td align="center" style="background:${colors.primary};border-radius:10px"><a href="${escape(block.href ?? '')}" target="_blank" rel="noopener noreferrer" style="display:block;color:${colors.background};padding:14px 12px;text-decoration:none;font-size:16px;font-weight:600;line-height:1.6">${text}</a></td></tr></table>`;
    else if (block.kind === 'heading') output += `<h2 style="margin:24px 0 12px;font-size:21px;line-height:1.5;font-weight:600;color:${colors.primary}">${text}</h2>`;
    else output += `<p style="margin:0 0 16px;font-size:16px;line-height:1.9;color:${colors.foreground}">${text}</p>`;
  }
  if (inPink) output += '</td></tr></table>';
  return output;
}

export function isInboundWelcome(draft: { communication_kind?: string; message_kind?: string }): boolean {
  return draft.communication_kind === 'system' && draft.message_kind === 'inbound_welcome';
}

export function canBroadcastCommunication(draft: { communication_kind?: string; message_kind?: string }): boolean {
  return !isInboundWelcome(draft);
}
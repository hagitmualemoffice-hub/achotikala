/** Structured, escaped information-email text; stored in the existing draft body. */
export type InformationBlock = { kind: 'paragraph' | 'heading' | 'button' | 'link' | 'card'; text: string; href?: string; icon?: string; pink: boolean };

export function informationLink(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

export function informationBlocks(body: string): InformationBlock[] {
  let pink = false;
  let cards = false;
  return body.split(/\n\s*\n/).flatMap<InformationBlock>(chunk => {
    const text = chunk.trim();
    if (!text) return [];
    if (text === ':::pink') { pink = true; return []; }
    if (text === ':::cards') { cards = true; return []; }
    if (text === ':::') { pink = false; cards = false; return []; }
    if (cards) {
      // "icon **title**\ndescription" -> one designed card.
      const card = text.match(/^(\S+)\s+(\*\*[^\n]+\*\*)\n([\s\S]+)$/);
      if (card) return [{ kind: 'card' as const, icon: card[1], text: `${card[2]}\n${card[3]}`, pink }];
    }
    const subtle = text.match(/^>\s*\[([^\]\n]+)\]\(([^\s)]+)\)$/);
    const subtleHref = subtle ? informationLink(subtle[2]) : null;
    if (subtle && subtleHref) return [{ kind: 'link' as const, text: subtle[1], href: subtleHref, pink }];
    const link = text.match(/^\[([^\]\n]+)\]\(([^\s)]+)\)$/);
    const href = link ? informationLink(link[2]) : null;
    if (link && href) return [{ kind: 'button' as const, text: link[1], href, pink }];
    return [{ kind: text.startsWith('## ') ? 'heading' as const : 'paragraph' as const, text: text.replace(/^## /, ''), pink }];
  });
}

const escape = (text: string) => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));

export function informationBodyHtml(body: string, colors: { primary: string; background: string; foreground: string; accent: string }): string {
  const font = "Heebo,Arial,sans-serif";
  const blocks = informationBlocks(body);
  let output = '';
  let inPink = false;
  for (const block of blocks) {
    if (block.pink !== inPink) {
      if (inPink) output += '</td></tr></table>';
      if (block.pink) output += `<table role="presentation" width="100%" style="margin-top:32px;background:#fdf7f9;border:1px solid #f6dde5;border-radius:16px"><tr><td style="padding:22px 22px 6px"><div style="width:36px;height:3px;background:${colors.primary};border-radius:2px;margin:0 0 4px;opacity:.6"></div>`;
      inPink = block.pink;
    }
    const text = escape(block.text).replace(/\*\*(.+?)\*\*/g, `<strong style="font-family:${font};font-weight:600">$1</strong>`).replace(/\n/g, '<br>');
    if (block.kind === 'card') {
      const [head, ...rest] = text.split('<br>');
      output += `<table role="presentation" width="100%" style="margin:0 0 10px;background:#ffffff;border:1px solid #f3e1e7;border-radius:14px;border-collapse:separate;box-shadow:0 4px 14px rgba(211,91,126,.08)"><tr><td width="52" valign="top" style="padding:16px 16px 16px 0"><div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:50%;background:${colors.accent};font-size:19px">${escape(block.icon ?? '')}</div></td><td valign="top" style="padding:16px 12px 16px 16px"><div style="font-size:16px;font-weight:600;color:${colors.foreground};margin:0 0 4px">${head}</div><div style="font-size:14px;line-height:1.7;color:#5d7183">${rest.join('<br>')}</div></td></tr></table>`;
    } else if (block.kind === 'link') output += `<p style="margin:0 0 16px;text-align:center"><a href="${escape(block.href ?? '')}" target="_blank" rel="noopener noreferrer" style="color:${colors.primary};font-size:15px;font-weight:600;text-decoration:underline">${text} ←</a></p>`;
    else if (block.kind === 'button' && block.pink) output += `<table role="presentation" width="100%" style="margin:18px 0 16px"><tr><td align="center"><a href="${escape(block.href ?? '')}" target="_blank" rel="noopener noreferrer" style="display:inline-block;color:${colors.primary};border:1px solid ${colors.primary};border-radius:999px;padding:10px 22px;text-decoration:none;font-size:15px;font-weight:600;line-height:1.5">${text}</a></td></tr></table>`;
    else if (block.kind === 'heading' && block.pink) output += `<div aria-hidden="true" style="text-align:center;font-size:32px;line-height:1.5;margin:0 0 8px">🌸</div><h2 style="margin:10px 0 10px;font-size:19px;line-height:1.5;font-weight:600;color:${colors.foreground}">${text}</h2>`;
    else if (block.kind === 'paragraph' && block.pink) output += `<p style="margin:0 0 12px;font-size:15px;line-height:1.85;color:#5d7183">${text}</p>`;
    else if (block.kind === 'button') output += `<table role="presentation" width="100%" style="margin:20px 0"><tr><td align="center" style="background:${colors.primary};border-radius:10px"><a href="${escape(block.href ?? '')}" target="_blank" rel="noopener noreferrer" style="display:block;color:${colors.background};padding:14px 12px;text-decoration:none;font-size:16px;font-weight:600;line-height:1.6">${text}</a></td></tr></table>`;
    else if (block.kind === 'heading') output += `<h2 style="margin:24px 0 12px;font-size:21px;line-height:1.5;font-weight:600;color:${colors.primary}">${text}</h2>`;
    else output += `<p style="margin:0 0 16px;font-size:16px;line-height:1.9;color:${colors.foreground}">${text}</p>`;
  }
  if (inPink) output += '</td></tr></table>';
  // Gmail does not reliably inherit the outer table font into nested tables.
  return output.replace(/style="/g, `style="font-family:${font};`);
}

export function isInboundWelcome(draft: { communication_kind?: string; message_kind?: string }): boolean {
  return draft.communication_kind === 'system' && draft.message_kind === 'inbound_welcome';
}

export function canBroadcastCommunication(draft: { communication_kind?: string; message_kind?: string }): boolean {
  return !isInboundWelcome(draft);
}
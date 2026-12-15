import { eventEmailHtml } from '../../../supabase/functions/_shared/eventEmailHtml';
import type { CommunicationDraft } from '../lib/eventCommunication';
import brandLogo from '@/assets/logo-achoti-kala.png';
import { isInboundWelcome } from '../../../supabase/functions/_shared/informationEmail';
import { BROADCAST_UNSUBSCRIBE_URL } from '../../../supabase/functions/_shared/broadcastSignature';

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
const safeImage = (value: string) => {
  if (!value.trim()) return '';
  try { const url = new URL(value, window.location.origin); return ['http:', 'https:'].includes(url.protocol) ? url.href : ''; }
  catch { return ''; }
};

export default function InformationEmailPreview({ draft }: { draft: CommunicationDraft }) {
  const logos = [...(draft.show_brand_logo ? [{ url: draft.brand_logo_url || brandLogo, alt: 'אחותי כלה' }] : []), ...draft.extra_logos];
  const logoHtml = logos.map(logo => `<img src="${escape(safeImage(logo.url))}" alt="${escape(logo.alt)}" width="100" style="max-width:120px;max-height:72px;object-fit:contain;margin:8px">`).join('');
  const html = eventEmailHtml({ title: draft.title, body: draft.body, registrationHref: '', logoHtml, coverUrl: safeImage(draft.cover_image ?? ''), event: {}, information: true, unsubscribeUrl: isInboundWelcome(draft) ? undefined : BROADCAST_UNSUBSCRIBE_URL });
  return <iframe title="תצוגת מייל מידע" srcDoc={html} sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" className="w-full min-h-[900px] border-0" onLoad={event => {
    const frame = event.currentTarget;
    const height = frame.contentDocument?.documentElement.scrollHeight;
    if (height) frame.height = String(height + 24);
  }} />;
}
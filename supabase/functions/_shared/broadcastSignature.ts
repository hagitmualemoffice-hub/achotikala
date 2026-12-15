// Shared by mailing senders and admin previews, never by personal welcome replies.
export const BROADCAST_UNSUBSCRIBE_URL = 'https://achotikala.com/unsubscribe';
export const broadcastSignatureLinks = {
  website: 'https://achotikala.com/',
  signup: 'https://docs.google.com/forms/d/e/1FAIpQLSdB-_Nr1a1yiVhCTmUPEdVD-jwg4n_S5Bcq01-0sq8XVH64Ng/viewform',
  yodaat: 'https://shimurporiut.com/',
  offline: 'https://docs.google.com/forms/d/e/1FAIpQLSdgGpuJ14_x10GyA2OCHYqekhgTwMjM911XhIi-UzTOB1kSsA/viewform?usp=header',
  yodaatOffline: 'https://drive.google.com/uc?export=download&id=1QdDmaDay6bDShry5wlpUcCYh0TCzqJRW',
};

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

export function broadcastSignatureHtml(unsubscribeUrl = BROADCAST_UNSUBSCRIBE_URL): string {
  const font = "Heebo,'Segoe UI',Arial,sans-serif";
  const link = (text: string, href: string) => href
    ? `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer" style="font-family:${font};color:#d35b7e;text-decoration:underline">${escape(text)}</a>`
    : escape(text);
  const paragraph = (html: string) => `<p style="font-family:${font};margin:0 0 12px;font-size:14px;line-height:1.8">${html}</p>`;
  return `<div dir="rtl" style="font-family:${font};direction:rtl;text-align:right;color:#5d7183;padding:22px 28px;border-top:1px solid #e6e6e6;background:#fdf8fa;overflow-wrap:anywhere">
    <p style="font-family:${font};margin:0 0 16px;font-size:18px;font-weight:600;color:#354d64">אחותי כלה ❤️ מקום בשבילך</p>
    ${paragraph(`${link('אתר אחותי כלה', broadcastSignatureLinks.website)}- מרחב חדשני לרווקות חרדיות`)}
    ${paragraph(`${link('להצטרפות לתפוצה', broadcastSignatureLinks.signup)}- ככה תתעדכני באירועים ובכל מה שחדש`)}
    ${paragraph(`${link('אתר יודעת', broadcastSignatureLinks.yodaat)}- מרכז הידע לשימור פוריות`)}
    <p style="font-family:${font};margin:20px 0 12px;font-size:14px;font-weight:600;color:#354d64">אם החסימה לא מאפשרת לך להיכנס</p>
    ${paragraph(`${link('אתר אחותי כלה אופליין', broadcastSignatureLinks.offline)} - זה לגמרי מרגיש כמו אתר רגיל, ויש בו את כל היכולות. דקה השקעה שלך ואת מחוברת לכל היופי, התוכן והעדכונים באתר`)}
    ${paragraph(`${link('אתר יודעת אופליין', broadcastSignatureLinks.yodaatOffline)}- כל המידע על שימור פוריות (קישור לקובץ התקנה, כל ההוראות בפשוטות בתוך התיקיה)`)}
    <p style="font-family:${font};margin:20px 0 0;font-size:12px;color:#8a8a8a">להסרה מרשימת התפוצה 🙃 ${link('כאן', unsubscribeUrl)}</p>
  </div>`;
}
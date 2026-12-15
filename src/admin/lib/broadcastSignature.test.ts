import { describe, expect, it } from 'vitest';
import { eventEmailHtml } from '../../../supabase/functions/_shared/eventEmailHtml';
import { BROADCAST_UNSUBSCRIBE_URL } from '../../../supabase/functions/_shared/broadcastSignature';

const input = { title: 'בדיקה', body: 'תוכן', registrationHref: '', logoHtml: '', coverUrl: '', event: {} };
describe('mailing signature delivery scope', () => {
  it.each([false, true])('includes one signature and removal link on event/system mail (%s)', information => {
    const doc = new DOMParser().parseFromString(eventEmailHtml({ ...input, information, unsubscribeUrl: BROADCAST_UNSUBSCRIBE_URL }), 'text/html');
    expect(doc.querySelectorAll(`a[href="${BROADCAST_UNSUBSCRIBE_URL}"]`)).toHaveLength(1);
    expect(doc.querySelectorAll('a[href="https://shimurporiut.com/"]')).toHaveLength(1);
  });
  it('does not add broadcast links to a personal welcome reply', () => {
    const doc = new DOMParser().parseFromString(eventEmailHtml({ ...input, information: true }), 'text/html');
    expect(doc.querySelector(`a[href="${BROADCAST_UNSUBSCRIBE_URL}"]`)).toBeNull();
    expect(doc.querySelector('a[href="https://shimurporiut.com/"]')).toBeNull();
  });
});
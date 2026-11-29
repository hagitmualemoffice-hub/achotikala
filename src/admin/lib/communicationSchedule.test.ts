import { describe, it, expect } from 'vitest';
import { nextScheduledAt, inquiryNamesBody, type CommunicationSchedule } from '../../../supabase/functions/_shared/communicationSchedule';
const weekly: CommunicationSchedule = { frequency: 'weekly', hour: 20, weekday: 4, interval: 1, start: '2026-11-28', end: '', count: null };
describe('recurring communications', () => {
  it('sends Ruhama Thursday at 20:00 Israel winter time', () => {
    expect(nextScheduledAt(weekly, new Date('2026-11-28T21:00:00Z'))).toBe('2026-12-03T18:00:00.000Z');
  });
  it('keeps 20:00 Israel time in summer', () => {
    expect(nextScheduledAt({ ...weekly, start: '2027-06-01' }, new Date('2027-06-01T00:00:00Z'))).toBe('2027-06-03T17:00:00.000Z');
  });
  it('sends inquiry names Saturday at 21:00 Israel time', () => {
    expect(nextScheduledAt({ ...weekly,hour:21,weekday:6,start:'2026-11-29' },new Date('2026-11-28T23:55:00Z'))).toBe('2026-12-05T19:00:00.000Z');
  });
  it('stops after the selected number of full mailings', () => {
    expect(nextScheduledAt({ ...weekly, count: 2 }, new Date('2026-12-04T00:00:00Z'), 2)).toBeNull();
  });
  it('stops after the end date', () => {
    expect(nextScheduledAt({ ...weekly, end: '2026-12-02' }, new Date('2026-11-28T21:00:00Z'))).toBeNull();
  });
  it('sends a one-time schedule only once', () => {
    expect(nextScheduledAt({ ...weekly, frequency: 'once' }, new Date('2026-11-27T21:00:00Z'), 1)).toBeNull();
  });
  it('supports every three days', () => {
    expect(nextScheduledAt({ ...weekly, frequency: 'days', interval: 3 }, new Date('2026-11-29T21:00:00Z'))).toBe('2026-12-01T18:00:00.000Z');
  });
  it('uses the supplied live names, not sample names', () => {
    expect(inquiryNamesBody('{{unanswered_boys}}', ['אבי מגן', 'דביר חובב'])).toBe('אבי מגן?\n\nדביר חובב?');
  });
});
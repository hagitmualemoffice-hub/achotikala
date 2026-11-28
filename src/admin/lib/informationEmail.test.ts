import { describe, expect, it } from 'vitest';
import { canBroadcastCommunication, informationBlocks, informationLink, isInboundWelcome } from '../../../supabase/functions/_shared/informationEmail';
import { welcomeInformationDraft } from './welcomeInformation';
import { initialSystemCommunication, newSystemCommunication } from './eventCommunication';

describe('information email delivery rules', () => {
  it('opens a broadcast-ready empty campaign when only the welcome is saved', () => {
    const draft = initialSystemCommunication([welcomeInformationDraft()]);
    expect(draft.message_kind).toBe('announcement');
    expect(draft.body).toBe('');
    expect(draft.id).toBeUndefined();
    expect(canBroadcastCommunication(draft)).toBe(true);
  });
  it('opens the latest regular system message instead of a newer personal welcome', () => {
    const regular = { ...newSystemCommunication(), id: 'regular', subject: 'עדכון לחברות' };
    expect(initialSystemCommunication([welcomeInformationDraft(), regular]).id).toBe('regular');
  });
  it('starts each new system email with website audience and no prior send identity', () => {
    const draft = newSystemCommunication();
    expect(draft.communication_kind).toBe('system');
    expect(draft.audience).toBe('website');
    expect(draft.id).toBeUndefined();
    expect(draft.planned_at).toBeNull();
  });
  it('the requested initiated-email welcome is not eligible for mailing-list delivery', () => {
    expect(isInboundWelcome(welcomeInformationDraft())).toBe(true);
    expect(canBroadcastCommunication(welcomeInformationDraft())).toBe(false);
    expect(canBroadcastCommunication({ communication_kind: 'system', message_kind: 'announcement' })).toBe(true);
  });
  it('fertility information links directly to the existing fertility page', () => {
    const buttons = informationBlocks(welcomeInformationDraft().body).filter(block => block.kind === 'button');
    expect(buttons.map(block => block.href)).toEqual(['https://achotikala.com/#communities', 'https://shimurporiut.com/']);
    expect(informationBlocks(welcomeInformationDraft().body).filter(block => block.kind === 'link').map(block => block.href)).toEqual(['https://achotikala.com/']);
    expect(buttons[1]?.pink).toBe(true);
    expect(buttons[0]?.pink).toBe(false);
  });
  it('information links reject executable and non-web destinations', () => {
    expect(informationLink('javascript:alert(1)')).toBeNull();
    expect(informationLink('data:text/html,bad')).toBeNull();
    expect(informationLink('https://shimurporiut.com/')).toBe('https://shimurporiut.com/');
  });
});
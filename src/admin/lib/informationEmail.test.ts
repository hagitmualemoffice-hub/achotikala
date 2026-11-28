import { describe, expect, it } from 'vitest';
import { canBroadcastCommunication, informationBlocks, informationLink, isInboundWelcome } from '../../../supabase/functions/_shared/informationEmail';
import { welcomeInformationDraft } from './welcomeInformation';

describe('information email delivery rules', () => {
  it('the requested initiated-email welcome is not eligible for mailing-list delivery', () => {
    expect(isInboundWelcome(welcomeInformationDraft())).toBe(true);
    expect(canBroadcastCommunication(welcomeInformationDraft())).toBe(false);
    expect(canBroadcastCommunication({ communication_kind: 'system', message_kind: 'announcement' })).toBe(true);
  });
  it('fertility information links directly to the existing fertility page', () => {
    const buttons = informationBlocks(welcomeInformationDraft().body).filter(block => block.kind === 'button');
    expect(buttons.map(block => block.href)).toEqual(['https://achotikala.com/#communities', 'https://achotikala.com/shimur-poriut']);
    expect(informationBlocks(welcomeInformationDraft().body).filter(block => block.kind === 'link').map(block => block.href)).toEqual(['https://achotikala.com/']);
    expect(buttons[2]?.pink).toBe(true);
    expect(buttons[0]?.pink).toBe(false);
  });
  it('information links reject executable and non-web destinations', () => {
    expect(informationLink('javascript:alert(1)')).toBeNull();
    expect(informationLink('data:text/html,bad')).toBeNull();
    expect(informationLink('https://achotikala.com/shimur-poriut')).toBe('https://achotikala.com/shimur-poriut');
  });
});
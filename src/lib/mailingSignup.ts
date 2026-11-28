export function mailingSignupReady(singleHaredi: boolean, age28Plus: boolean, wantsWhatsapp: boolean, acceptsRules: boolean) {
  return singleHaredi && age28Plus && (!wantsWhatsapp || acceptsRules);
}
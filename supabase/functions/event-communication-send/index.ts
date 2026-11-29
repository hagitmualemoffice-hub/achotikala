import { canBroadcastCommunication } from '../_shared/informationEmail.ts';
import { communicationSource } from '../_shared/communicationSource.ts';
import { eventEmailHtml } from '../_shared/eventEmailHtml.ts';
import { safeRegistrationHref } from '../_shared/registration.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { nextScheduledAt } from '../_shared/communicationSchedule.ts';

const schema = z.object({
  draft_id: z.string().uuid().optional(),
  mode: z.enum(['status', 'send', 'schedule', 'pause', 'cron', 'dry_run']).default('send'),
  confirm_wave: z.number().int().min(1).optional(),
  preview_to: z.string().trim().email().max(255).optional(),
});
const UNSUBSCRIBE_URL = 'https://achotikala.com/unsubscribe';
const WAVE_CAP = 450;
const nextWaveSize = (remaining: number) =>
  remaining <= 0 ? 0 : remaining <= WAVE_CAP ? remaining : Math.min(WAVE_CAP, Math.ceil(remaining / 2));

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const escape = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
const absolute = (value: string) => {
  if (!value) return '';
  const url = new URL(value, 'https://achotikala.com');
  if (url.protocol !== 'https:') throw new Error('Image URLs must use HTTPS');
  return url.href;
};
const b64 = (value: string) =>
  btoa(Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join(''));
const email = z.string().trim().email().max(255);

const handleRequest = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL');
    const anon = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const gatewayKey = Deno.env.get('LOVABLE_API_KEY');
    const gmailKey = Deno.env.get('GOOGLE_MAIL_API_KEY');
    if (!url || !anon || !serviceKey || !gatewayKey || !gmailKey) return json({ error: 'Gmail is not configured' }, 503);

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const automated = parsed.data.mode === 'cron';
    const service = createClient(url, serviceKey, { auth: { persistSession: false } });
    const authorization = req.headers.get('Authorization') ?? '';
    const caller = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
    if (automated) {
      const denied = authenticateCronRequest(req);
      if (denied) return json({ error: 'Unauthorized' }, denied.status);
    } else {
    const { data: auth, error: authError } = await caller.auth.getUser();
    if (authError || !auth.user) return json({ error: 'Unauthorized' }, 401);
    const { data: isAdmin, error: roleError } = await caller.rpc('has_role', { _user_id: auth.user.id, _role: 'admin' });
    if (roleError || !isAdmin) return json({ error: 'Forbidden' }, 403);
    }
    let draftId = parsed.data.draft_id;
    if (automated && !draftId) {
      const due = await service.from('event_communications').select('id').eq('schedule_enabled', true).lte('next_send_at', new Date().toISOString()).order('next_send_at').limit(1);
      if (due.error) return json({ error: due.error.message }, 502);
      draftId = due.data?.[0]?.id;
      if (!draftId) return json({ idle: true });
    }
    if (!draftId) return json({ error: 'Draft required' }, 400);
    const reader = automated ? service : caller;
    const { data: stored, error: draftError } = await reader.from('event_communications').select('*').eq('id', draftId).single();
    let draft = stored;
    let occurrence = '';
    if (draftError || !draft) return json({ error: 'Draft not found' }, 404);
    if (!canBroadcastCommunication(draft)) return json({ error: 'מייל ההיכרות מיועד למענה לפנייה יזומה בלבד, ולא לשליחה לתפוצה' }, 400);
    const configSchema = z.object({ frequency: z.enum(['once','daily','weekly','fortnightly','monthly','days']), hour: z.number().int().min(0).max(23), weekday: z.number().int().min(0).max(6), interval: z.number().int().min(1).max(365), start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), end: z.string().refine(v => !v || /^\d{4}-\d{2}-\d{2}$/.test(v)), count: z.number().int().min(1).max(1000).nullable() });
    if (parsed.data.mode === 'pause') {
      const result = await service.from('event_communications').update({ schedule_enabled: false }).eq('id',draftId);
      return result.error ? json({ error: result.error.message }, 400) : json({ paused: true });
    }
    if (parsed.data.mode === 'schedule') {
      if (draft.audience !== 'website') return json({ error: 'תזמון נתמך כרגע ברשימת התפוצה באתר בלבד' },400);
      if (draft.automation_state === 'sending' || draft.automation_state === 'paused') return json({ error: 'יש לבדוק את תוצאת השליחה האחרונה בגימייל לפני חידוש' },409);
      const config = configSchema.parse(draft.schedule_config);
      const next = draft.occurrence_at ? draft.next_send_at : nextScheduledAt(config,new Date(),draft.completed_sends);
      if (!next) return json({ error: 'אין מועד עתידי מתאים; בדקי תאריך התחלה, סיום ומספר שליחות' },400);
      const result = await service.from('event_communications').update({ schedule_enabled:true,next_send_at:next,automation_error:null }).eq('id',draftId);
      return result.error ? json({ error:result.error.message },400) : json({ scheduled:true,next_send_at:next });
    }
    if (automated) {
      const claim = await service.rpc('communication_claim_occurrence',{ _id:draftId });
      if (claim.error) return json({ error:claim.error.message },502);
      if (!claim.data) return json({ idle:true });
      draft = claim.data.draft;
      occurrence = claim.data.occurrence_at;
    } else if (draft.message_kind === 'inquiry_digest') {
      const names = await caller.rpc('communication_unanswered_names');
      if (names.error) return json({ error:names.error.message },502);
      const values = z.array(z.string()).parse(names.data);
      draft.body = draft.body.replace(/\{\{unanswered_boys\}\}/g,values.map(n => `${n.replace(/[\r\n*#\[\]<>]/g,' ')}?`).join('\n\n'));
      if (parsed.data.mode === 'dry_run') return json({ body:draft.body,names:values });
    }
    if (!draft) return json({ error:'Draft required' },400);
    if (parsed.data.mode === 'dry_run') return json({ body:draft.body });
    if (!automated && parsed.data.mode === 'send' && (draft.schedule_enabled || draft.occurrence_at)) return json({ error:'יש להשהות ולסיים את הסבב האוטומטי לפני שליחה ידנית' },409);
    if (!draft.subject.trim() || !draft.title.trim()) return json({ error: 'חסרה כותרת' }, 400);
    const registrationHref = safeRegistrationHref(draft.registration_url);
    if (registrationHref === null) return json({ error: 'יש להזין קישור טיקצ׳אק או כתובת מייל תקינים להרשמה' }, 400);
    let sourceEvent: Record<string, unknown> | null = null;
    if (draft.communication_kind !== 'system') {
      const result = await reader.from('events_db').select('*').eq('id', draft.event_id).single();
      if (result.error || !result.data) return json({ error: 'Event not found' }, 404);
      sourceEvent = result.data;
    }
    const { event, coverUrl } = communicationSource(draft, sourceEvent);

    // Content version: a changed text is a new message; the same text never reaches anyone twice.
    const fingerprint = JSON.stringify([draft.subject, draft.title, draft.body, draft.registration_url, draft.show_brand_logo, draft.extra_logos, ...(draft.communication_kind === 'system' ? [draft.cover_image] : []), ...(automated ? [occurrence] : [])]);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fingerprint));
    const contentHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');

    const [{ data: authorized, error: audienceError }, { data: already, error: alreadyError }] = await Promise.all([
      service.from('authorized_emails').select('email').eq('authorized', true),
      service.from('event_communication_recipients').select('email').eq('communication_id', draftId).eq('content_hash', contentHash),
    ]);
    if (audienceError || alreadyError) {
      const details = audienceError?.message ?? alreadyError?.message ?? 'Audience lookup failed';
      console.error(`Audience lookup failed: ${details}`);
      return json({ error: 'Audience lookup failed', details }, 502);
    }
    const sent = new Set((already ?? []).map((row) => String(row.email).trim().toLowerCase()));
    const audience = [...new Set((authorized ?? []).map((row) => String(row.email).trim().toLowerCase()))]
      .filter((address) => email.safeParse(address).success && !sent.has(address));

    const { data: sends, error: sendsError } = await service.from('event_communication_sends')
      .select('wave, recipient_count, created_at, content_hash').eq('communication_id', draftId).order('created_at');
    if (sendsError) return json({ error: 'Send history lookup failed', details: sendsError.message }, 502);
    const currentWaves = (sends ?? []).filter((row) => row.content_hash === contentHash);
    const olderVersionSent = (sends ?? []).some((row) => row.content_hash !== contentHash);
    const nextWave = currentWaves.length + 1;
    const status = {
      total: audience.length + sent.size,
      sent: sent.size,
      remaining: audience.length,
      next_wave: nextWave,
      next_wave_size: nextWaveSize(audience.length),
      waves: currentWaves.map((row) => ({ wave: row.wave, count: row.recipient_count, at: row.created_at })),
      older_version_sent: olderVersionSent,
    };
    if (parsed.data.mode === 'status') return json(status);

    const completeOccurrence = async (remaining: number) => {
      const completed = (stored?.completed_sends ?? 0) + (remaining === 0 ? 1 : 0);
      const next = remaining > 0 ? new Date(Math.floor(Date.now()/3600000)*3600000+3600000).toISOString() : nextScheduledAt(configSchema.parse(stored?.schedule_config),new Date(),completed);
      const result = await service.from('event_communications').update({ automation_state:'idle',claimed_at:null,completed_sends:completed,next_send_at:next,...(remaining === 0 ? { occurrence_at:null,occurrence_snapshot:null } : {}) }).eq('id',draftId);
      if (result.error) throw new Error(result.error.message);
      if (!next) await service.from('event_communications').update({schedule_enabled:false}).eq('id',draftId);
    };
    const waveSize = nextWaveSize(audience.length);
    if (!waveSize) {
      if (automated) { await completeOccurrence(0); return json({completed:true,sent:0}); }
      return json({ ...status, error: 'כל הרשימה כבר קיבלה את ההודעה הזאת' }, 409);
    }
    if (!automated && parsed.data.confirm_wave !== nextWave)
      return json({ ...status, error: 'המצב השתנה — יש לאשר מחדש את הגל הבא' }, 409);
    // Admin-only preview: send this exact campaign to one address instead of the whole list.
    const batch = parsed.data.preview_to ? [parsed.data.preview_to.toLowerCase()] : audience.slice(0, waveSize);
    const remaining = parsed.data.preview_to ? audience.length : audience.length - batch.length;

    const wave = nextWave;
    const pauseAutomation = async (reason: string) => {
      if (automated) await service.from('event_communications').update({ schedule_enabled:false,automation_state:'paused',automation_error:reason }).eq('id',draftId);
    };

    const headers = { Authorization: `Bearer ${gatewayKey}`, 'X-Connection-Api-Key': gmailKey };
    const base = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me';
    const profile = await fetch(`${base}/profile`, { headers });
    if (!profile.ok) {
      const details = await profile.text();
      console.error(`Gmail profile [${profile.status}]: ${details}`);
      await pauseAutomation(`Gmail ${profile.status}: ${details}`);
      return json({ error: 'Gmail request failed', status: profile.status, details }, profile.status);
    }
    const account = email.parse((await profile.json()).emailAddress);

    const logos = z.array(z.object({ url: z.string().max(4096), alt: z.string().max(200) })).max(8).parse(draft.extra_logos);
    const palette = { background: '#ffffff', foreground: '#354d64', primary: '#d35b7e', muted: '#737373', border: '#e6e6e6' };
    const logoHtml = [...(draft.show_brand_logo && draft.brand_logo_url ? [{ url: draft.brand_logo_url, alt: 'אחותי כלה' }] : []), ...logos]
      .map((logo) => `<img src="${escape(absolute(logo.url))}" alt="${escape(logo.alt)}" width="100" style="max-width:120px;max-height:72px;object-fit:contain;margin:8px;vertical-align:middle">`).join('');
    const html = eventEmailHtml({ title: draft.title, body: draft.body, registrationHref, logoHtml, coverUrl: coverUrl ? absolute(coverUrl) : '', event, information: draft.communication_kind === 'system', unsubscribeUrl: UNSUBSCRIBE_URL });

    // Hidden copy: the batch goes out in Bcc so no reader sees the other addresses.
    const mime = [
      `To: ${account}`,
      `Bcc: ${batch.join(', ')}`,
      `Subject: =?UTF-8?B?${b64(draft.subject.replace(/[\r\n]/g, ' '))}?=`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      `List-Unsubscribe: <${UNSUBSCRIBE_URL}>`,
      '',
      b64(html),
    ].join('\r\n');

    // Unknown provider outcomes are never automatically replayed.
    if (automated) {
      const latest = await service.from('event_communications').select('schedule_enabled').eq('id',draftId).single();
      if (latest.error) throw new Error(latest.error.message);
      if (!latest.data?.schedule_enabled) {
        await service.from('event_communications').update({automation_state:'idle',claimed_at:null}).eq('id',draftId);
        return json({paused:true});
      }
    }
    const response = await fetch(`${base}/messages/send`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: b64(mime).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }),
    }).catch(async error => { await pauseAutomation('תוצאת השליחה אינה ידועה; בדקי בגימייל לפני חידוש'); throw error; });
    if (!response.ok) {
      const details = await response.text();
      console.error(`Gmail send [${response.status}]: ${details}`);
      await pauseAutomation(`Gmail ${response.status}: ${details}`);
      return json({ error: 'Gmail request failed', status: response.status, details }, response.status);
    }
    const result = await response.json();

    const { error: recordError } = await service.from('event_communication_recipients').insert(batch.map((address) => ({ communication_id: draftId, email: address, wave, content_hash: contentHash })));
    if (recordError) console.error(`Recipient record failed: ${recordError.message}`);
    const { error: sendError } = await service.from('event_communication_sends').insert({ communication_id: draftId, wave, recipient_count: batch.length, content_hash: contentHash, message_id: result.id ?? null });
    if (sendError) console.error(`Send record failed: ${sendError.message}`);
    if (automated) {
      if (recordError || sendError) {
        await pauseAutomation('המייל נשלח אך רישום השליחה נכשל; אין לחדש ללא בדיקה');
        return json({ error:'Send log failed after delivery' },502);
      }
      try { await completeOccurrence(remaining); }
      catch (error) { await pauseAutomation(String(error)); return json({error:'Completion log failed'},502); }
    }

    return json({ sent: batch.length, remaining, wave, message_id: result.id ?? null });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 400);
  }
};

Deno.serve(async req => {
  const body = req.method === 'POST' ? await req.clone().json().catch(() => null) : null;
  if (body?.mode !== 'cron' || body?.draft_id) return handleRequest(req);
  const denied = authenticateCronRequest(req);
  if (denied) return json({error:'Unauthorized'},denied.status);
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return json({error:'Configuration missing'},503);
  const service = createClient(url,key,{auth:{persistSession:false}});
  const due = await service.from('event_communications').select('id').eq('schedule_enabled',true).lte('next_send_at',new Date().toISOString()).order('next_send_at').limit(10);
  if (due.error) return json({error:due.error.message},502);
  const results: {id:string;status:number}[] = [];
  for (const item of due.data ?? []) {
    const response = await handleRequest(new Request(req.url,{method:'POST',headers:req.headers,body:JSON.stringify({mode:'cron',draft_id:item.id})}));
    results.push({id:item.id,status:response.status});
  }
  return json({idle:results.length===0,results});
});

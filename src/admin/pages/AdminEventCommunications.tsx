import { plainEventText } from "@/lib/eventText";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Save, Send, MessageCircle, Plus, Trash2, Upload, Loader2, Users } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { default as WhatsappShare } from "@/admin/components/WhatsappShare";
import { uploadToMedia } from "@/admin/lib/media";
import { registrationHref, registrationLabel, whatsappMessage, bodyToHtml, plannedInstant, initialSystemCommunication, newSystemCommunication, type CommunicationDraft } from "@/admin/lib/eventCommunication";
import type { DbRow } from "@/hooks/useEvents";
import InformationEmailPreview from "@/admin/components/InformationEmailPreview";
import { welcomeInformationDraft } from "@/admin/lib/welcomeInformation";
import { informationLink, isInboundWelcome } from "../../../supabase/functions/_shared/informationEmail";
import brandLogo from "@/assets/logo-achoti-kala.png";
import CommunicationScheduleControls from '@/admin/components/CommunicationScheduleControls';
import { inquiryNamesBody } from '../../../supabase/functions/_shared/communicationSchedule';
import { broadcastSignatureHtml } from '../../../supabase/functions/_shared/broadcastSignature';

type SendStatus = { total: number; sent: number; remaining: number; next_wave: number; next_wave_size: number; waves: { wave: number; count: number; at: string }[]; older_version_sent: boolean };

const invokeSend = async (body: Record<string, unknown>): Promise<SendStatus & { error?: string }> => {
  const { data, error } = await supabase.functions.invoke("event-communication-send", { body });
  if (error) {
    const detail = error instanceof FunctionsHttpError ? await error.context.text() : error.message;
    try { const parsed = JSON.parse(detail); if (parsed?.total != null) return parsed; throw new Error(parsed?.error ?? detail); }
    catch (e) { if (e instanceof SyntaxError) throw new Error(detail); throw e; }
  }
  return data;
};

const localTime = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function AdminEventCommunications({ system = false }: { system?: boolean }) {
  const { id } = useParams();
  const requestedDraft = useSearchParams()[0].get("draft");
  const [event, setEvent] = useState<DbRow | null>(null);
  const [draft, setDraft] = useState<CommunicationDraft | null>(null);
  const engagement = useQuery({
    queryKey: ["engagement-announcement", "communication", draft?.id],
    enabled: system && !!draft?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("engagement_announcements")
        .select("mobile_image_url").eq("communication_id", draft!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [history, setHistory] = useState<CommunicationDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<SendStatus | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [registrationMode, setRegistrationMode] = useState<"tickchak" | "email" | null>(null);
  const [libaConfirm, setLibaConfirm] = useState(false);
  const [buttonText, setButtonText] = useState("");
  const [buttonUrl, setButtonUrl] = useState("");
  const [dirty, setDirty] = useState(false);
  const [inquiryNames, setInquiryNames] = useState<string[]>([]);
  const inboundWelcome = draft ? isInboundWelcome(draft) : false;
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  // Wraps the selected text in a mark: bold (**…**) or a larger line (## …).
  const mark = (kind: "bold" | "large") => {
    const el = bodyRef.current;
    if (!el || !draft) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    let next: string;
    if (kind === "bold") next = value.slice(0, a) + "**" + (value.slice(a, b) || "טקסט מודגש") + "**" + value.slice(b);
    else { const lineStart = value.lastIndexOf("\n", a - 1) + 1; next = value.startsWith("## ", lineStart) ? value.slice(0, lineStart) + value.slice(lineStart + 3) : value.slice(0, lineStart) + "## " + value.slice(lineStart); }
    change({ body: next });
    requestAnimationFrame(() => el.focus());
  };
  const addInformationButton = () => {
    const href = informationLink(buttonUrl);
    if (!href || !buttonText.trim() || /[\[\]\n]/.test(buttonText)) { toast.error("יש להזין טקסט לכפתור וקישור HTTPS תקין"); return; }
    change({ body: `${draft?.body ?? ""}\n\n[${buttonText.trim()}](${href})` });
    setButtonText(""); setButtonUrl("");
  };
  const pinkSection = () => {
    const el = bodyRef.current;
    if (!el || !draft) return;
    const a = el.selectionStart, b = el.selectionEnd;
    const selected = draft.body.slice(a, b) || "## כותרת החלק\n\nהטקסט שלך";
    change({ body: `${draft.body.slice(0, a)}\n\n:::pink\n\n${selected}\n\n:::\n\n${draft.body.slice(b)}` });
  };
  const change = (patch: Partial<CommunicationDraft>) => { setDirty(true); setDraft(current => current ? { ...current, ...patch } : current); };

  useEffect(() => {
    let cancelled = false;
    if (system) {
      void supabase.from("event_communications").select("*").eq("communication_kind", "system").order("created_at", { ascending: false }).then(result => {
        if (cancelled) return;
        if (result.error) { setFailed(true); toast.error(result.error.message); return; }
        const existing = (result.data ?? []) as unknown as CommunicationDraft[];
        setHistory(existing);
        setDraft(existing.find(item => item.id === requestedDraft) ?? initialSystemCommunication(existing));
      });
    } else if (id) {
      Promise.all([
        supabase.from("events_db").select("*").eq("id", id).single(),
        supabase.from("event_communications").select("*").eq("event_id", id).order("created_at", { ascending: false }),
      ]).then(([ev, messages]) => {
        if (cancelled) return;
        if (ev.error || messages.error) { setFailed(true); toast.error(ev.error?.message ?? messages.error?.message); return; }
        const row = ev.data as unknown as DbRow;
        setEvent(row);
        const existing = (messages.data ?? []) as unknown as CommunicationDraft[];
        setHistory(existing);
        setDraft(existing[0] ?? { event_id: id, subject: row.title, title: row.title, body: plainEventText(row.description ?? ""), registration_url: row.registration?.url ?? "", brand_logo_url: "", show_brand_logo: true, extra_logos: row.partner_logo ? [row.partner_logo] : [], audience: "website", google_label: "", message_kind: "announcement", planned_at: null });
      });
    }
    return () => { cancelled = true; };
  }, [id, system, requestedDraft]);

  const save = async (): Promise<string | null> => {
    if (!draft) return null;
    if (draft.registration_url.trim() && !registrationHref(draft.registration_url)) { toast.error("יש להזין קישור טיקצ׳אק או כתובת מייל תקינים להרשמה"); return null; }
    if (!draft.subject.trim() || !draft.title.trim()) { toast.error("יש להזין נושא וכותרת"); return null; }
    const { id: draftId, system_post_id: _post, published_at: _published, schedule_enabled: _enabled, next_send_at: _next, completed_sends: _completed, automation_state: _state, automation_error: _error, occurrence_at: _occurrence, occurrence_snapshot: _snapshot, claimed_at: _claimed, ...fields } = draft;
    if (fields.show_brand_logo && !fields.brand_logo_url) {
      const response = await fetch(brandLogo);
      if (!response.ok) throw new Error("הלוגו לא נטען");
      const bitmap = await createImageBitmap(await response.blob());
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext("2d");
      if (!context) { bitmap.close(); throw new Error("הלוגו לא נטען"); }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.86));
      if (!blob || blob.size > 500000) throw new Error("הלוגו גדול מדי");
      fields.brand_logo_url = (await uploadToMedia(blob, "achoti-kala-logo.webp", "אחותי כלה")).url;
    }
    const payload = { ...fields, extra_logos: fields.extra_logos, status: "draft", ...(system ? { communication_kind: "system", event_id: null } : {}) };
    const query = draftId ? supabase.from("event_communications").update(payload).eq("id", draftId) : supabase.from("event_communications").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error || !data) { toast.error(error?.message ?? "השמירה נכשלה"); return null; }
    const saved = data as unknown as CommunicationDraft;
    setDraft(saved);
    setHistory(previous => [saved, ...previous.filter(item => item.id !== saved.id)]);
    toast.success("הטיוטה נשמרה; טרם נקבעה שליחה");
    return data.id;
  };

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try { await action(); } catch (error) { toast.error(error instanceof Error ? error.message : "הפעולה נכשלה"); }
    finally { setBusy(false); }
  };
  const scheduleAction = async (mode: 'schedule' | 'pause') => {
    const draftId = mode === 'schedule' ? await save() : draft?.id;
    if (!draftId) return;
    await invokeSend({ draft_id:draftId,mode });
    const result = await supabase.from('event_communications').select('*').eq('id',draftId).single();
    if (result.error) throw new Error(result.error.message);
    const updated = result.data as unknown as CommunicationDraft;
    setDraft(updated); setHistory(items => items.map(item => item.id === draftId ? updated : item));
    toast.success(mode === 'schedule' ? 'השליחה האוטומטית הופעלה' : 'השליחה האוטומטית הושהתה');
  };
  useEffect(() => {
    if (draft?.message_kind !== 'inquiry_digest') { setInquiryNames([]); return; }
    let cancelled = false;
    void supabase.rpc('communication_unanswered_names').then(({data,error}) => {
      if (cancelled) return;
      if (error) { toast.error(error.message); return; }
      setInquiryNames(Array.isArray(data) ? data.filter((value): value is string => typeof value === 'string') : []);
    });
    return () => { cancelled = true; };
  },[draft?.message_kind]);
  const sendTest = async () => {
    const recipient = z.string().trim().email().max(254).safeParse(testEmail);
    if (!recipient.success) { toast.error("יש להזין כתובת מייל תקינה לבדיקה"); return; }
    if (!draft) return;
    if (draft.registration_url.trim() && !registrationHref(draft.registration_url)) { toast.error("יש להזין קישור טיקצ׳אק או כתובת מייל תקינים להרשמה"); return; }
    const draftId = await save();
    if (!draftId) return;
    const { data, error } = await supabase.functions.invoke("event-communication-test", { body: { draft_id: draftId, recipient: recipient.data } });
    if (error) {
      const detail = error instanceof FunctionsHttpError ? await error.context.text() : error.message;
      throw new Error(detail);
    }
    toast.success(`מייל הבדיקה נשלח ל־${data.recipient}`);
  };
  const refreshStatus = async (draftId: string) => setStatus(await invokeSend({ draft_id: draftId, mode: "status" }));
  useEffect(() => { setStatus(null); setDirty(false); if (draft?.id && !isInboundWelcome(draft)) void refreshStatus(draft.id).catch(() => undefined); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.id, draft?.message_kind]);
  // Step 1: save and show where the list stands; nothing is sent until the dialog is confirmed.
  const prepareSend = async () => {
    if (!draft) return;
    if (draft.registration_url.trim() && !registrationHref(draft.registration_url)) { toast.error("יש להזין קישור טיקצ׳אק או כתובת מייל תקינים להרשמה"); return; }
    const draftId = await save();
    if (!draftId) return;
    setDirty(false);
    const current = await invokeSend({ draft_id: draftId, mode: "status" });
    setStatus(current);
    if (!current.remaining) { toast.info("כל הרשימה כבר קיבלה את ההודעה הזאת"); return; }
    setConfirming(true);
  };
  const confirmSend = async () => {
    if (!draft?.id || !status) return;
    setConfirming(false);
    const result = await invokeSend({ draft_id: draft.id, mode: "send", confirm_wave: status.next_wave });
    if (result.error) { setStatus(result); throw new Error(result.error); }
    await refreshStatus(draft.id);
    toast.success(`גל ${status.next_wave} נשלח`);
  };
  const publishLiba = async () => {
    setLibaConfirm(false);
    const draftId = await save();
    if (!draftId) return;
    const { data: postId, error } = await supabase.rpc("community_publish_communication", { _draft_id: draftId });
    if (error) throw new Error(error.message);
    setDraft(current => current ? { ...current, system_post_id: postId, published_at: new Date().toISOString() } : current);
    toast.success("ההודעה מופיעה בליבה בהודעות מערכת");
  };
  const uploadLogo = async (file: File | undefined, cover = false) => {
    if (!file || !draft) return;
    if (!file.type.startsWith("image/")) throw new Error("יש לבחור תמונה");
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, (cover ? 1600 : 1024) / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) { bitmap.close(); throw new Error("התמונה לא נטענה"); }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.86));
    if (!blob || blob.size > 500000) throw new Error("התמונה גדולה מדי; יש לבחור תמונה קטנה יותר");
    const uploaded = await uploadToMedia(blob, cover ? "system-message.webp" : "event-logo.webp", cover ? draft.title : "לוגו אירוע");
    if (cover) change({ cover_image: uploaded.url });
    else change({ extra_logos: [...draft.extra_logos, { url: uploaded.url, alt: "לוגו נוסף" }] });
  };

  if (failed) return <p role="alert">לא ניתן לפתוח את האירוע.</p>;
  if ((!system && !event) || !draft) return <Loader2 aria-label="טוענת" className="h-6 w-6 animate-spin" />;
  const coverImage = system ? draft.cover_image : event?.cover_image;
  const mode = draft.registration_url ? (draft.registration_url.startsWith("mailto:") ? "email" : "tickchak") : registrationMode ?? "tickchak";
  return <div dir="rtl" className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><Button asChild variant="ghost" size="sm"><Link to={system ? "/admin" : "/admin/events"}><ArrowRight className="h-4 w-4" />{system ? "לוח בקרה" : "אירועים"}</Link></Button><h1 className="text-2xl font-medium">{system ? "מיילי מידע והודעות מערכת" : "פרסום ותזכורות"}</h1>{event && <p className="text-sm text-muted-foreground">{event.title}</p>}</div>
      <div className="flex flex-wrap gap-2"><Button variant={system ? "default" : "outline"} disabled={busy} onClick={() => { setStatus(null); setDirty(false); setDraft(system ? newSystemCommunication() : { ...draft, id: undefined, system_post_id: null, published_at: null, planned_at: null }); }}><Plus className="h-4 w-4 me-2" />{system ? "מייל חדש לתפוצה" : "הודעה נוספת"}</Button>{system && <Button variant="outline" disabled={busy} onClick={() => { setDraft(history.find(item => isInboundWelcome(item)) ?? welcomeInformationDraft()); setStatus(null); }}>מייל היכרות אישי</Button>}</div>
    </header>
    {inboundWelcome && <div role="status" className="space-y-3 border-s-4 border-primary bg-accent p-4 text-sm leading-relaxed"><p>מייל ההיכרות שמור למענה אישי. המענה האוטומטי באתר כבוי.</p><Button variant="outline" disabled={busy} onClick={() => { setDraft(newSystemCommunication()); setStatus(null); }}>פתיחת מייל חדש לתפוצה</Button></div>}
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="min-w-0 space-y-5">
        {history.length > 0 && <div className="space-y-2"><Label htmlFor="saved-communication">טיוטות שמורות</Label><Select disabled={busy} value={draft.id ?? "new"} onValueChange={value => { if (value === "new" && system) { setDraft(newSystemCommunication()); setStatus(null); return; } const item = history.find(item => item.id === value); if (item) setDraft(item); }}><SelectTrigger id="saved-communication"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="new">{system ? "מייל חדש לתפוצה" : "הודעה חדשה"}</SelectItem>{history.map(item => <SelectItem key={item.id} value={item.id ?? ""}>{item.subject}{system && (isInboundWelcome(item) ? " — מענה אישי" : " — לתפוצה")}</SelectItem>)}</SelectContent></Select></div>}
        {!system && <div className="space-y-2"><Label htmlFor="message-kind">סוג הודעה</Label><Select value={draft.message_kind} onValueChange={message_kind => change({ message_kind })}><SelectTrigger id="message-kind"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="announcement">פרסום האירוע</SelectItem><SelectItem value="early_end">סיום הרשמה מוקדמת</SelectItem><SelectItem value="update">עדכון נוסף</SelectItem></SelectContent></Select></div>}
        <div className="space-y-2"><Label htmlFor="email-subject">נושא המייל</Label><Input id="email-subject" maxLength={255} value={draft.subject} onChange={e => change({ subject: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="message-title">כותרת בהודעה</Label><Input id="message-title" maxLength={system ? 80 : 500} value={draft.title} onChange={e => change({ title: e.target.value })} /></div>
        <div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="message-body">טקסט</Label><div className="flex gap-1"><Button type="button" variant="outline" size="sm" onClick={() => mark("bold")} className="font-bold">הדגשה</Button><Button type="button" variant="outline" size="sm" onClick={() => mark("large")}>גופן גדול</Button></div></div><p className="text-xs text-muted-foreground">מסמנים מילים ולוחצים "הדגשה". "גופן גדול" מגדיל את כל השורה. אותו עיצוב יופיע במייל ובוואטסאפ (בוואטסאפ שורה גדולה מופיעה מודגשת).</p><Textarea ref={bodyRef} id="message-body" className="min-h-48" maxLength={20000} value={draft.body} onChange={e => change({ body: e.target.value })} /></div>
        {system && <div className="space-y-3 border-t pt-4">
          <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="information-button-text">טקסט הכפתור</Label><Input id="information-button-text" value={buttonText} onChange={e => setButtonText(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="information-button-url">קישור הכפתור</Label><Input id="information-button-url" type="url" dir="ltr" value={buttonUrl} onChange={e => setButtonUrl(e.target.value)} /></div></div>
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!buttonText.trim() || !informationLink(buttonUrl)} onClick={addInformationButton}>הוספת כפתור</Button><Button variant="outline" onClick={pinkSection}>חלק בוורוד בהיר</Button></div>
        </div>}
        {!system && <>
        <div className="space-y-2"><Label htmlFor="registration-mode">אפשרות הרשמה</Label><Select value={mode} onValueChange={value => { setRegistrationMode(value === "email" ? "email" : "tickchak"); change({ registration_url: "" }); }}><SelectTrigger id="registration-mode"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tickchak">הרשמה בטיקצ׳אק</SelectItem><SelectItem value="email">הרשמה במייל</SelectItem></SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="registration-link">{mode === "email" ? "כתובת מייל להרשמה" : "קישור לטיקצ׳אק"}</Label><Input dir="ltr" id="registration-link" type={mode === "email" ? "email" : "url"} maxLength={mode === "email" ? 254 : 4096} placeholder={mode === "email" ? "name@example.com" : "https://tickchak.co.il/..."} value={mode === "email" ? draft.registration_url.replace(/^mailto:/, "") : draft.registration_url} onChange={e => change({ registration_url: mode === "email" && e.target.value.trim() ? `mailto:${e.target.value.trim()}` : e.target.value })} />{draft.registration_url.trim() && !registrationHref(draft.registration_url) && <p className="text-sm text-destructive">{mode === "email" ? "יש להזין כתובת מייל תקינה להרשמה" : "יש להזין קישור HTTPS לטיקצ׳אק"}</p>}</div>
        </>}
        {system && <div className="space-y-3"><Label>תמונת ההודעה</Label><Button asChild variant="outline" disabled={busy}><label className="cursor-pointer"><Upload className="h-4 w-4 me-2" />העלאת תמונה<input aria-label="העלאת תמונת הודעה" type="file" accept="image/*" className="sr-only" onChange={e => { const file = e.target.files?.[0]; void run(() => uploadLogo(file, true)); e.target.value = ""; }} /></label></Button>{draft.cover_image && <Button variant="ghost" size="icon" aria-label="הסרת תמונת הודעה" onClick={() => change({ cover_image: "" })}><Trash2 className="h-4 w-4" /></Button>}</div>}
        <div className="flex items-center justify-between"><Label htmlFor="brand-logo">לוגו אחותי כלה מעל התמונה</Label><Switch id="brand-logo" checked={draft.show_brand_logo} onCheckedChange={show_brand_logo => change({ show_brand_logo })} /></div>
        <div className="space-y-2"><Label htmlFor="brand-logo-url">קישור ללוגו אחותי כלה במייל</Label><Input id="brand-logo-url" dir="ltr" placeholder="https://" value={draft.brand_logo_url} onChange={e => change({ brand_logo_url: e.target.value })} /></div>
        <div className="space-y-3"><div className="flex items-center justify-between"><Label>לוגואים נוספים</Label><Button asChild variant="outline" size="sm" disabled={busy || draft.extra_logos.length >= 8}><label className="cursor-pointer"><Upload className="h-4 w-4 me-2" />העלאת לוגו<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={e => { const file = e.target.files?.[0]; void run(() => uploadLogo(file)); e.target.value = ""; }} /></label></Button></div>{draft.extra_logos.map((logo, index) => <div key={index} className="flex items-center gap-2"><img src={logo.url} alt={logo.alt} className="h-12 w-16 object-contain" /><Input aria-label={`תיאור לוגו ${index + 1}`} value={logo.alt} onChange={e => change({ extra_logos: draft.extra_logos.map((item, i) => i === index ? { ...item, alt: e.target.value } : item) })} /><Button variant="ghost" size="icon" aria-label={`הסרת לוגו ${index + 1}`} onClick={() => change({ extra_logos: draft.extra_logos.filter((_, i) => i !== index) })}><Trash2 className="h-4 w-4" /></Button></div>)}</div>
        {!inboundWelcome && <><div className="space-y-2"><Label htmlFor="audience">נמענות</Label><Select value={draft.audience} onValueChange={audience => change({ audience })}><SelectTrigger id="audience"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="website">רשימת התפוצה באתר</SelectItem><SelectItem value="google">אנשי קשר בגוגל</SelectItem><SelectItem value="both">שתי הרשימות</SelectItem></SelectContent></Select></div>
        {draft.audience !== "website" && <div className="space-y-2"><Label htmlFor="google-label">תווית אנשי הקשר בגוגל</Label><Input id="google-label" value={draft.google_label} onChange={e => change({ google_label: e.target.value })} /><p className="text-xs text-muted-foreground">קריאת אנשי הקשר בגוגל עדיין אינה מחוברת.</p></div>}
        {system ? <CommunicationScheduleControls draft={draft} change={change} busy={busy} activate={() => void run(() => scheduleAction('schedule'))} pause={() => void run(() => scheduleAction('pause'))} /> : <div className="space-y-2"><Label htmlFor="planned-send">מועד שליחה מבוקש — טיוטה בלבד</Label><Input id="planned-send" type="datetime-local" value={localTime(draft.planned_at)} onChange={e => change({ planned_at: plannedInstant(e.target.value) })} /><p className="text-sm text-muted-foreground">המועד נשמר בטיוטה ולא מפעיל שליחה אוטומטית. השליחה עצמה נעשית בלחיצה על "שליחה לתפוצה".</p></div>}
        </>}
        <div className="space-y-2"><Label htmlFor="test-email">כתובת מייל לבדיקה</Label><div className="flex flex-wrap gap-2"><Input id="test-email" type="email" dir="ltr" maxLength={254} placeholder="name@example.com" className="min-w-0 flex-1 basis-56" value={testEmail} disabled={busy} onChange={e => setTestEmail(e.target.value)} /><Button variant="outline" disabled={busy || !z.string().trim().email().max(254).safeParse(testEmail).success} onClick={() => void run(sendTest)}><Send className="h-4 w-4 me-2" />שליחת מייל בדיקה</Button></div></div>
        <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void run(save)}><Save className="h-4 w-4 me-2" />שמירת טיוטה</Button><WhatsappShare text={whatsappMessage(draft, system ? undefined : event ?? undefined)} image={engagement.isFetching ? undefined : engagement.data?.mobile_image_url ?? coverImage ?? undefined} logo={!system && draft.show_brand_logo ? draft.brand_logo_url || brandLogo : undefined} />{system && !inboundWelcome && <Button variant="outline" disabled={busy || draft.title.trim().length < 4 || !draft.body.trim()} onClick={() => setLibaConfirm(true)}>פרסום בליבה</Button>}{!inboundWelcome && <Button variant="secondary" disabled={busy} onClick={() => void run(prepareSend)}><Users className="h-4 w-4 me-2" />שליחה לתפוצה</Button>}</div>
        {!inboundWelcome && <p className="text-xs text-muted-foreground">כל שליחה לתפוצה יוצאת תמיד בעותק מוסתר, אין אפשרות אחרת — אף נמענת לא רואה את הכתובות האחרות. כל מייל כולל קישור להסרה מרשימת התפוצה. הרשימה נשלחת בגלים: גל אחד היום, גל שני אחר כך, עד שהכול יצא.</p>}
        {status && <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm" aria-live="polite">
          <p className="font-medium">מצב השליחה לתפוצה{dirty ? " (לפני השמירה של השינויים)" : ""}</p>
          {status.older_version_sent && <p className="text-primary">גרסה קודמת של ההודעה כבר נשלחה. הטקסט שונה, ולכן זו הודעה חדשה שתישלח מההתחלה לכל הרשימה.</p>}
          <div className="h-2 overflow-hidden rounded-full bg-border"><div className="h-full bg-primary" style={{ width: `${status.total ? (status.sent / status.total) * 100 : 0}%` }} /></div>
          <p>נשלח ל־{status.sent} מתוך {status.total} · עוד לא נשלח ל־{status.remaining}</p>
          {status.waves.length === 0 ? <p className="text-muted-foreground">עוד לא נשלח לאף אחת.</p> : <ul className="space-y-1">{status.waves.map(w => <li key={w.wave}>✓ גל {w.wave} נשלח ל־{w.count} נמענות · {new Date(w.at).toLocaleString("he-IL")}</li>)}</ul>}
          {status.remaining > 0 ? <p>הגל הבא: גל {status.next_wave} ל־{status.next_wave_size} נמענות.</p> : status.sent > 0 && <p className="font-medium">כל הרשימה קיבלה את ההודעה. אי אפשר לשלוח אותה שוב בלי לשנות את הטקסט.</p>}
        </div>}
        {system && !inboundWelcome && <><p className="text-sm text-muted-foreground">{draft.published_at ? "ההודעה פורסמה בליבה; פרסום נוסף יעדכן את אותה הודעה." : "טרם פורסם בליבה"}</p><AlertDialog open={libaConfirm} onOpenChange={setLibaConfirm}><AlertDialogContent dir="rtl"><AlertDialogHeader><AlertDialogTitle>לפרסם בהודעות מערכת בליבה?</AlertDialogTitle><AlertDialogDescription>ההודעה והתמונה יהיו גלויות לחברות ליבה. הפעולה אינה שולחת מייל או הודעת וואטסאפ.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>ביטול</AlertDialogCancel><AlertDialogAction onClick={() => void run(publishLiba)}>מאשרת פרסום בליבה</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>}
        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>לשלוח את גל {status?.next_wave}?</AlertDialogTitle>
              <AlertDialogDescription className="space-y-2 text-right">
                {status?.waves.map(w => <span key={w.wave} className="block">✓ גל {w.wave} כבר נשלח ל־{w.count} נמענות ({new Date(w.at).toLocaleString("he-IL")}).</span>)}
                <span className="block">עכשיו יישלח בעותק מוסתר ל־{status?.next_wave_size} נמענות שעוד לא קיבלו. מי שכבר קיבלה לא תקבל שוב.</span>
                {status && status.remaining > status.next_wave_size && <span className="block">אחרי הגל הזה יישארו {status.remaining - status.next_wave_size} לגל הבא.</span>}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={() => void run(confirmSend)}>{status?.waves.length ? `מאשרת: הגל הקודם נשלח — שלחי את גל ${status.next_wave}` : "מאשרת — שלחי את גל 1"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
      <section className="min-w-0"><h2 className="mb-3 text-sm font-medium text-muted-foreground">תצוגה מקדימה</h2>{system ? <InformationEmailPreview draft={draft.message_kind === 'inquiry_digest' ? { ...draft,body:inquiryNamesBody(draft.body,inquiryNames) } : draft} /> : <article className="overflow-hidden rounded-lg border bg-background">
        <div className="flex flex-wrap items-center justify-center gap-4 p-5">{draft.show_brand_logo && <img src={draft.brand_logo_url || brandLogo} alt="אחותי כלה" className="h-16 w-28 object-contain" />}{draft.extra_logos.map((logo, i) => <img key={i} src={logo.url} alt={logo.alt} className="h-16 w-24 object-contain" />)}</div>
        {coverImage && <img src={coverImage} alt={draft.title} className="w-full object-cover" />}
        <div className="space-y-5 p-6"><h2 className="whitespace-pre-line break-words text-2xl font-semibold">{draft.title}</h2>{event && <p className="text-sm text-muted-foreground">{event.date_tbd === true ? "פרטים בקרוב" : <>{new Date(event.event_date).toLocaleDateString("he-IL")} · {event.event_time}</>}<br />{event.location} {event.city}</p>}<p className="break-words text-base leading-relaxed" dangerouslySetInnerHTML={{ __html: bodyToHtml(draft.body) }} /><div className="flex flex-wrap gap-4">{event?.early_price != null && <p className="text-primary">רישום מוקדם: ₪{event?.early_price}{event?.early_price_deadline ? ` · עד ${new Date(event?.early_price_deadline).toLocaleDateString("he-IL")}` : ""}</p>}{event?.regular_price != null && <p>רישום רגיל: ₪{event?.regular_price}</p>}</div>{registrationHref(draft.registration_url) && <Button asChild className="h-auto min-h-10 w-full whitespace-normal break-all"><a href={registrationHref(draft.registration_url)} target="_blank" rel="noopener noreferrer">{registrationLabel(draft.registration_url)}</a></Button>}</div>
        <div dangerouslySetInnerHTML={{ __html: broadcastSignatureHtml() }} />
      </article>}</section>
    </div>
  </div>;
}
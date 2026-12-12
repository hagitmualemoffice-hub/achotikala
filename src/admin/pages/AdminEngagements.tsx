import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Mail, Megaphone, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { uploadToMedia } from "@/admin/lib/media";
import WhatsappShare from "@/admin/components/WhatsappShare";
import { drawEngagement, engagementImage, type EngagementVariant } from "@/admin/lib/engagementImage";
import { brideEmailSchema, engagementContactText, withEngagementContact, brideName, engagementAlt, engagementEmailText, engagementVisibleUntil, groomName, isEngagementVisible, type EngagementAnnouncement, type EngagementNames } from "@/lib/engagement";

const name = (max: number, required: boolean) => {
  const base = z.string().trim().max(max, "השם ארוך מדי");
  return required ? base.min(1, "חובה למלא שם פרטי") : base;
};
const NamesSchema = z.object({
  bride_first_name: name(30, true),
  bride_last_name: name(40, false),
  groom_first_name: name(30, true),
  groom_last_name: name(40, false),
  bride_email: brideEmailSchema,
});
const EMPTY: EngagementNames = { bride_first_name: "", bride_last_name: "", groom_first_name: "", groom_last_name: "", bride_email: "" };
const SAMPLE: EngagementNames = { bride_first_name: "שם הכלה", bride_last_name: "משפחה", groom_first_name: "שם החתן", groom_last_name: "משפחה" };
const LIST_KEY = ["engagement-announcements", "admin"];

function Preview({ variant, names, label }: { variant: EngagementVariant; names: EngagementNames; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const canvas = document.createElement("canvas");
    drawEngagement(canvas, variant, names).then(() => {
      const target = ref.current;
      if (cancelled || !target) return;
      target.width = canvas.width; target.height = canvas.height;
      target.getContext("2d")?.drawImage(canvas, 0, 0);
      setFailed(false);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [variant, names]);
  return <figure className="space-y-2">
    <figcaption className="text-sm font-medium text-muted-foreground">{label}</figcaption>
    {failed ? <p role="alert" className="text-sm text-destructive">התצוגה המקדימה לא נטענה</p> : <canvas ref={ref} role="img" aria-label={label} className="block h-auto w-full rounded-lg border" />}
  </figure>;
}

export default function AdminEngagements() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [names, setNames] = useState<EngagementNames>(EMPTY);
  const [removing, setRemoving] = useState<EngagementAnnouncement | null>(null);
  const list = useQuery({
    queryKey: LIST_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("engagement_announcements").select("*").order("published_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as EngagementAnnouncement[];
    },
  });
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: LIST_KEY }),
    queryClient.invalidateQueries({ queryKey: ["engagement-announcements", "public"] }),
  ]);

  /** Prepares the mailing as a regular system-message draft; sending still needs the usual confirmation there. */
  const openMailing = async (item: EngagementAnnouncement) => {
    let draftId = item.communication_id ?? null;
    if (!draftId) {
      const { data, error } = await supabase.from("event_communications")
        .insert({ communication_kind: "system", message_kind: "announcement", audience: "website", status: "draft", show_brand_logo: true, cover_image: item.desktop_image_url, ...engagementEmailText(item) })
        .select("id").single();
      if (error || !data) throw new Error(error?.message ?? "הכנת המייל נכשלה");
      draftId = data.id;
      const linked = await supabase.from("engagement_announcements").update({ communication_id: draftId }).eq("id", item.id);
      if (linked.error) throw new Error(linked.error.message);
      await refresh();
    }
    const current = await supabase.from("event_communications").select("body,status").eq("id", draftId).single();
    if (current.error) throw new Error(current.error.message);
    const updated = await supabase.from("event_communications").update({ subject: engagementEmailText(item).subject, body: withEngagementContact(current.data.body ?? "", item.bride_email) }).eq("id", draftId).eq("status", "draft");
    if (updated.error) throw new Error(updated.error.message);
    navigate(`/admin/system-messages?draft=${draftId}`);
  };

  const publish = useMutation({
    mutationFn: async (withMailing: boolean) => {
      const parsed = NamesSchema.safeParse(names);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "יש לבדוק את השמות");
      const clean = parsed.data as EngagementNames;
      const [mobile, desktop] = await Promise.all([engagementImage("mobile", clean), engagementImage("desktop", clean)]);
      const alt = engagementAlt(clean);
      const [mobileUpload, desktopUpload] = await Promise.all([
        uploadToMedia(mobile, "engagement-mobile.webp", alt),
        uploadToMedia(desktop, "engagement-desktop.webp", alt),
      ]);
      const { data, error } = await supabase.from("engagement_announcements")
        .insert({ ...clean, bride_email: clean.bride_email || null, mobile_image_url: mobileUpload.url, desktop_image_url: desktopUpload.url })
        .select("*").single();
      if (error || !data) throw new Error(error?.message ?? "הפרסום נכשל");
      await refresh();
      setNames(EMPTY);
      toast.success("המודעה פורסמה באתר לחודש");
      if (withMailing) await openMailing(data as EngagementAnnouncement);
    },
    onError: error => toast.error(error instanceof Error ? error.message : "הפרסום נכשל"),
  });
  const mailing = useMutation({
    mutationFn: openMailing,
    onError: error => toast.error(error instanceof Error ? error.message : "הכנת המייל נכשלה"),
  });
  const saveEmail = useMutation({
    mutationFn: async ({ id, email }: { id: string; email: string }) => {
      const parsed = brideEmailSchema.parse(email.trim());
      const { error } = await supabase.from("engagement_announcements").update({ bride_email: parsed || null }).eq("id", id);
      if (error) throw new Error(error.message);
      await refresh();
    },
    onSuccess: () => toast.success("מייל הכלה נשמר"),
    onError: () => toast.error("לא ניתן לשמור. יש לבדוק שכתובת המייל תקינה"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("engagement_announcements").delete().eq("id", id);
      if (error) throw new Error(error.message);
      await refresh();
    },
    onSuccess: () => toast.success("המודעה הוסרה מהאתר"),
    onError: error => toast.error(error instanceof Error ? error.message : "ההסרה נכשלה"),
  });

  const busy = publish.isPending || mailing.isPending || remove.isPending || saveEmail.isPending;
  const ready = NamesSchema.safeParse(names).success;
  const shown: EngagementNames = {
    bride_first_name: names.bride_first_name.trim() || SAMPLE.bride_first_name,
    bride_last_name: names.bride_first_name.trim() ? names.bride_last_name : SAMPLE.bride_last_name,
    groom_first_name: names.groom_first_name.trim() || SAMPLE.groom_first_name,
    groom_last_name: names.groom_first_name.trim() ? names.groom_last_name : SAMPLE.groom_last_name,
  };
  const field = (key: keyof EngagementNames, label: string, max: number) => <div className="space-y-2">
    <Label htmlFor={key}>{label}</Label>
    <Input id={key} maxLength={max} value={names[key] ?? ""} disabled={busy} onChange={e => setNames(current => ({ ...current, [key]: e.target.value }))} />
  </div>;

  return <div dir="rtl" className="space-y-8">
    <header><h1 className="text-2xl font-medium">מודעות מאורסים</h1><p className="text-sm text-muted-foreground">ממלאים את שמות הכלה והחתן, ומפרסמים. המודעה מופיעה באתר חודש מיום הפרסום ויורדת מעצמה.</p></header>
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="min-w-0 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {field("bride_first_name", "שם הכלה", 30)}
          {field("bride_last_name", "שם משפחת הכלה", 40)}
          {field("groom_first_name", "שם החתן", 30)}
          {field("groom_last_name", "שם משפחת החתן", 40)}
        </div>
        <div className="space-y-2">
          <Label htmlFor="bride-email">מייל הכלה לתגובות מזל טוב (לא חובה)</Label>
          <Input id="bride-email" type="email" dir="ltr" maxLength={254} value={names.bride_email ?? ""} disabled={busy} onChange={e => setNames(current => ({ ...current, bride_email: e.target.value }))} />
          {!!names.bride_email && !brideEmailSchema.safeParse(names.bride_email).success && <p role="alert" className="text-xs text-destructive">יש להזין כתובת מייל תקינה</p>}
          <p className="text-xs text-muted-foreground">הכתובת תוצג באתר ובמייל לתפוצה. יש להזין אותה רק בהסכמת הכלה.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !ready} onClick={() => publish.mutate(true)}>{publish.isPending ? <Loader2 className="h-4 w-4 me-2 animate-spin" /> : <Mail className="h-4 w-4 me-2" />}פרסום באתר והכנת מייל לתפוצה</Button>
          <Button variant="outline" disabled={busy || !ready} onClick={() => publish.mutate(false)}><Megaphone className="h-4 w-4 me-2" />פרסום באתר בלבד</Button>
        </div>
        <p className="text-xs text-muted-foreground">המייל לתפוצה נפתח במסך „מיילי מידע והודעות מערכת” עם המודעה בפנים. שם בודקים אותו ולוחצים „שליחה לתפוצה”; שום מייל לא יוצא לפני האישור שם.</p>
      </section>
      <section className="grid min-w-0 grid-cols-[1fr_2fr] items-start gap-4">
        <Preview variant="mobile" names={shown} label="גרסת נייד ווואטסאפ" />
        <Preview variant="desktop" names={shown} label="גרסת מחשב" />
      </section>
    </div>
    <section className="space-y-3">
      <h2 className="text-lg font-medium">מודעות שפורסמו</h2>
      {list.isLoading && <Loader2 aria-label="טוענת" className="h-5 w-5 animate-spin" />}
      {list.isError && <p role="alert" className="text-sm text-destructive">לא ניתן לטעון את המודעות.</p>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">עוד לא פורסמה מודעה.</p>}
      <ul className="space-y-3">
        {list.data?.map(item => {
          const live = isEngagementVisible(item.published_at);
          return <li key={item.id} className="flex flex-wrap items-center gap-4 rounded-lg border bg-background p-3">
            <img src={item.mobile_image_url} alt={engagementAlt(item)} className="h-24 w-12 rounded object-cover" loading="lazy" />
            <div className="min-w-40 flex-1">
              <p className="font-medium">{brideName(item)} ו{groomName(item)}</p>
              <p className="text-sm text-muted-foreground">{live ? `מוצגת באתר עד ${engagementVisibleUntil(item.published_at).toLocaleDateString("he-IL")}` : `ירדה מהאתר ב־${engagementVisibleUntil(item.published_at).toLocaleDateString("he-IL")}`}</p>
              <form className="mt-2 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); const email = String(new FormData(e.currentTarget).get("email") ?? ""); saveEmail.mutate({ id: item.id, email }); }}>
                <Input key={item.bride_email ?? ""} name="email" type="email" dir="ltr" maxLength={254} defaultValue={item.bride_email ?? ""} aria-label={`מייל הכלה ${brideName(item)}`} className="w-60 max-w-full" disabled={busy} />
                <Button type="submit" variant="outline" size="sm" disabled={busy}>שמירת מייל הכלה</Button>
              </form>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm"><a href={item.mobile_image_url} target="_blank" rel="noopener noreferrer">תמונת נייד</a></Button>
              <Button asChild variant="outline" size="sm"><a href={item.desktop_image_url} target="_blank" rel="noopener noreferrer">תמונת מחשב</a></Button>
              <WhatsappShare text={[engagementAlt(item), engagementContactText(item.bride_email)].filter(Boolean).join("\n\n")} image={item.mobile_image_url} />
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => mailing.mutate(item)}><Mail className="h-4 w-4 me-2" />{item.communication_id ? "פתיחת המייל לתפוצה" : "הכנת מייל לתפוצה"}</Button>
              <Button variant="ghost" size="icon" aria-label={`הסרת המודעה של ${brideName(item)}`} disabled={busy} onClick={() => setRemoving(item)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </li>;
        })}
      </ul>
    </section>
    <AlertDialog open={!!removing} onOpenChange={open => { if (!open) setRemoving(null); }}>
      <AlertDialogContent dir="rtl">
        <AlertDialogHeader><AlertDialogTitle>להסיר את המודעה מהאתר?</AlertDialogTitle><AlertDialogDescription>המודעה של {removing ? brideName(removing) : ""} תימחק ולא תופיע עוד באתר. מייל שכבר נשלח לא מושפע.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter className="gap-2"><AlertDialogCancel>ביטול</AlertDialogCancel><AlertDialogAction onClick={() => { if (removing) remove.mutate(removing.id); setRemoving(null); }}>הסרה</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

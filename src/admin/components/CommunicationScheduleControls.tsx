import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CalendarClock, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { israelDate, type CommunicationSchedule } from '../../../supabase/functions/_shared/communicationSchedule';
import type { CommunicationDraft } from '../lib/eventCommunication';

export default function CommunicationScheduleControls({ draft, change, busy, activate, pause }: {
  draft: CommunicationDraft; change: (patch: Partial<CommunicationDraft>) => void; busy: boolean;
  activate: () => void; pause: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const config: CommunicationSchedule = draft.schedule_config ?? { frequency:'weekly',hour:20,weekday:4,interval:1,start:israelDate(),end:'',count:null };
  const edit = (patch: Partial<CommunicationSchedule>) => change({ schedule_config: { ...config,...patch } });
  const locked = busy || draft.schedule_enabled === true || !!draft.occurrence_at;
  return <section className="space-y-4 border-t pt-5">
    <h2 className="flex items-center gap-2 font-medium"><CalendarClock className="h-5 w-5 text-primary" />שליחה אוטומטית חוזרת</h2>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2"><Label htmlFor="schedule-frequency">תדירות</Label><Select disabled={locked} value={config.frequency} onValueChange={value => edit({ frequency:value as CommunicationSchedule['frequency'] })}><SelectTrigger id="schedule-frequency"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="once">פעם אחת</SelectItem><SelectItem value="daily">כל יום</SelectItem><SelectItem value="weekly">כל שבוע</SelectItem><SelectItem value="fortnightly">כל שבועיים</SelectItem><SelectItem value="monthly">כל חודש</SelectItem><SelectItem value="days">אחת למספר ימים</SelectItem></SelectContent></Select></div>
      <div className="space-y-2"><Label htmlFor="schedule-hour">שעה — שעון ישראל</Label><Select disabled={locked} value={String(config.hour)} onValueChange={value => edit({ hour:Number(value) })}><SelectTrigger id="schedule-hour"><SelectValue /></SelectTrigger><SelectContent>{Array.from({length:24},(_,hour) => <SelectItem key={hour} value={String(hour)}>{String(hour).padStart(2,'0')}:00</SelectItem>)}</SelectContent></Select></div>
      {['weekly','fortnightly'].includes(config.frequency) && <div className="space-y-2"><Label htmlFor="schedule-weekday">יום בשבוע</Label><Select disabled={locked} value={String(config.weekday)} onValueChange={value => edit({ weekday:Number(value) })}><SelectTrigger id="schedule-weekday"><SelectValue /></SelectTrigger><SelectContent>{['ראשון','שני','שלישי','רביעי','חמישי','שישי','מוצאי שבת'].map((day,index) => <SelectItem key={day} value={String(index)}>{day}</SelectItem>)}</SelectContent></Select></div>}
      {config.frequency === 'days' && <div className="space-y-2"><Label htmlFor="schedule-interval">אחת לכמה ימים</Label><Input disabled={locked} id="schedule-interval" type="number" min={1} max={365} value={config.interval} onChange={e => edit({ interval:Number(e.target.value) })} /></div>}
      <div className="space-y-2"><Label htmlFor="schedule-start">מתאריך</Label><Input disabled={locked} id="schedule-start" type="date" value={config.start} onChange={e => edit({ start:e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="schedule-count">מספר שליחות</Label><Input disabled={locked} id="schedule-count" type="number" min={1} max={1000} placeholder="ללא הגבלה" value={config.count ?? ''} onChange={e => edit({ count:e.target.value ? Number(e.target.value) : null })} /></div>
      <div className="space-y-2"><Label htmlFor="schedule-end">עד תאריך (לא חובה)</Label><Input disabled={locked} id="schedule-end" type="date" min={config.start} value={config.end} onChange={e => edit({ end:e.target.value })} /></div>
    </div>
    <p className="text-sm text-muted-foreground">{draft.schedule_enabled ? 'פעילה' : 'לא פעילה'} · {draft.completed_sends ?? 0} שליחות מלאות{draft.schedule_enabled && draft.next_send_at ? ` · המועד הבא: ${new Date(draft.next_send_at).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})}` : ''}</p>
    {draft.automation_error && <p role="alert" className="text-sm text-destructive">{draft.automation_error}</p>}
    <div className="flex gap-2">{draft.schedule_enabled ? <Button variant="outline" disabled={busy} onClick={pause}><Pause className="h-4 w-4 me-2" />השהיית שליחה</Button> : <Button variant="outline" disabled={busy || draft.audience !== 'website'} onClick={() => { if (!draft.schedule_config) change({ schedule_config:config }); setConfirm(true); }}><Play className="h-4 w-4 me-2" />הפעלת שליחה אוטומטית</Button>}</div>
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent dir="rtl"><AlertDialogHeader><AlertDialogTitle>להפעיל שליחה אוטומטית לתפוצה?</AlertDialogTitle><AlertDialogDescription>„{draft.subject}” תישלח לרשימת התפוצה באתר בשעה {String(config.hour).padStart(2,'0')}:00 לפי ישראל, בתדירות שבחרת{config.count ? `, עד ${config.count} שליחות מלאות` : ', ללא הגבלת מספר שליחות'}{config.end ? ` ועד ${config.end}` : ''}. השליחה תהיה בעותק מוסתר ובגלים בהפרש של כשעה. ניתן להשהות בכל עת.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>ביטול</AlertDialogCancel><AlertDialogAction onClick={() => { setConfirm(false); activate(); }}>מאשרת הפעלה לתפוצה</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}
ALTER TABLE public.event_communications ADD COLUMN schedule_config jsonb, ADD COLUMN schedule_enabled boolean NOT NULL DEFAULT false, ADD COLUMN next_send_at timestamptz, ADD COLUMN completed_sends integer NOT NULL DEFAULT 0, ADD COLUMN automation_state text NOT NULL DEFAULT 'idle', ADD COLUMN automation_error text, ADD COLUMN occurrence_at timestamptz, ADD COLUMN occurrence_snapshot jsonb, ADD COLUMN claimed_at timestamptz;
CREATE OR REPLACE FUNCTION public.communication_unanswered_names() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role() <> 'service_role' AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(n.boy_name ORDER BY n.boy_name),'[]'::jsonb) FROM (SELECT DISTINCT btrim(q.boy_name) boy_name FROM public.community_inquiries q WHERE q.status='open' AND btrim(q.boy_name)<>'' AND NOT EXISTS (SELECT 1 FROM public.community_inquiry_offers o WHERE o.inquiry_id=q.id AND o.status='active')) n);
END $$;
REVOKE ALL ON FUNCTION public.communication_unanswered_names() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.communication_unanswered_names() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.communication_claim_occurrence(_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.event_communications; snap jsonb; names jsonb; names_text text;
BEGIN
 IF auth.role()<>'service_role' THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO c FROM public.event_communications WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR NOT c.schedule_enabled OR c.message_kind='inbound_welcome' OR c.next_send_at IS NULL OR c.next_send_at>now() THEN RETURN NULL; END IF;
 IF c.automation_state='sending' THEN
  IF c.claimed_at<now()-interval '15 minutes' THEN UPDATE public.event_communications SET schedule_enabled=false,automation_state='paused',automation_error='תוצאת השליחה האחרונה אינה ידועה; יש לבדוק בגימייל לפני חידוש' WHERE id=_id; END IF;
  RETURN NULL;
 END IF;
 IF c.automation_state='paused' THEN RETURN NULL; END IF;
 snap:=c.occurrence_snapshot;
 IF snap IS NULL THEN
  snap:=to_jsonb(c);
  IF c.message_kind='inquiry_digest' THEN
   names:=public.communication_unanswered_names();
   IF jsonb_array_length(names)=0 THEN
    UPDATE public.event_communications SET schedule_enabled=false,automation_state='paused',automation_error='אין כרגע פניות פתוחות ללא מענה; לא נשלח מייל' WHERE id=_id;
    RETURN NULL;
   END IF;
   SELECT string_agg(value||'?',E'\n\n' ORDER BY value) INTO names_text FROM jsonb_array_elements_text(names);
   snap:=jsonb_set(snap,'{body}',to_jsonb(replace(c.body,'{{unanswered_boys}}',names_text)));
  END IF;
 END IF;
 UPDATE public.event_communications SET automation_state='sending',claimed_at=now(),occurrence_at=coalesce(c.occurrence_at,c.next_send_at),occurrence_snapshot=snap,automation_error=NULL WHERE id=_id;
 RETURN jsonb_build_object('draft',snap,'occurrence_at',coalesce(c.occurrence_at,c.next_send_at),'completed_sends',c.completed_sends);
END $$;
REVOKE ALL ON FUNCTION public.communication_claim_occurrence(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.communication_claim_occurrence(uuid) TO service_role;
CREATE INDEX event_communications_due ON public.event_communications(next_send_at) WHERE schedule_enabled;

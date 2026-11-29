CREATE OR REPLACE FUNCTION public.validate_event_communication_draft() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'Only drafts are supported'; END IF;
 IF NEW.audience NOT IN ('website','google','both') THEN RAISE EXCEPTION 'Invalid audience'; END IF;
 IF NEW.message_kind NOT IN ('announcement','early_end','update','inbound_welcome','ruhama_consultation','inquiry_digest') THEN RAISE EXCEPTION 'Invalid message kind'; END IF;
 IF NEW.message_kind IN ('inbound_welcome','ruhama_consultation','inquiry_digest') AND NEW.communication_kind <> 'system' THEN RAISE EXCEPTION 'System draft required'; END IF;
 IF NEW.schedule_enabled AND (NEW.message_kind='inbound_welcome' OR NEW.audience<>'website') THEN RAISE EXCEPTION 'This draft cannot be scheduled'; END IF;
 IF length(NEW.subject)>255 OR length(NEW.title)>500 OR length(NEW.body)>20000 THEN RAISE EXCEPTION 'Message too long'; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
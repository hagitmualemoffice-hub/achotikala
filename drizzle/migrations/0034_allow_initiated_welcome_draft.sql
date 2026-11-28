CREATE OR REPLACE FUNCTION public.validate_event_communication_draft()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
 IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'Only drafts are supported until audience eligibility and scheduling are activated'; END IF;
 IF NEW.audience NOT IN ('website','google','both') THEN RAISE EXCEPTION 'Invalid audience'; END IF;
 IF NEW.message_kind NOT IN ('announcement','early_end','update','inbound_welcome') THEN RAISE EXCEPTION 'Invalid message kind'; END IF;
 IF NEW.message_kind = 'inbound_welcome' AND NEW.communication_kind <> 'system' THEN RAISE EXCEPTION 'Initiated-email welcome must be a system draft'; END IF;
 IF length(NEW.subject)>255 OR length(NEW.title)>500 OR length(NEW.body)>20000 THEN RAISE EXCEPTION 'Message too long'; END IF;
 NEW.updated_at := now();
 RETURN NEW;
END; $function$;
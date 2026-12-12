CREATE OR REPLACE FUNCTION public.communication_unanswered_names()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
 IF auth.role() <> 'service_role' AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(n.boy_name ORDER BY n.boy_name),'[]'::jsonb) FROM (
  SELECT DISTINCT btrim(q.boy_name) boy_name
  FROM public.community_inquiries q
  WHERE q.status='open'
   AND q.created_at >= now() - interval '14 days'
   AND q.created_at <= now()
   AND btrim(q.boy_name)<>''
   AND NOT EXISTS (SELECT 1 FROM public.community_inquiry_offers o WHERE o.inquiry_id=q.id AND o.status='active')
 ) n);
END $function$;

-- Exercise the actual production SELECT with isolated in-memory fixtures.
DO $test$
DECLARE selection text; actual jsonb;
BEGIN
 selection := substring(pg_get_functiondef('public.communication_unanswered_names()'::regprocedure) from '(?s)RETURN \((.*)\);');
 IF selection IS NULL THEN RAISE EXCEPTION 'Digest selection query not found'; END IF;
 selection := replace(replace(selection, 'public.community_inquiries', 'fixture_inquiries'), 'public.community_inquiry_offers', 'fixture_offers');
 EXECUTE $fixtures$
 WITH fixture_inquiries(id, boy_name, status, created_at) AS (VALUES
  (1, 'recent', 'open', now()-interval '1 day'),
  (2, 'boundary', 'open', now()-interval '14 days'),
  (3, 'old', 'open', now()-interval '14 days 1 second'),
  (4, 'answered', 'open', now()-interval '2 days'),
  (5, 'closed', 'closed', now()-interval '2 days'),
  (6, 'future', 'open', now()+interval '1 second'),
  (7, '  ', 'open', now()-interval '1 day'),
  (8, ' recent ', 'open', now()-interval '3 days'),
  (9, 'inactive_offer', 'open', now()-interval '3 days')
 ), fixture_offers(inquiry_id, status) AS (VALUES (4, 'active'), (9, 'cancelled'))
 $fixtures$ || selection INTO actual;
 IF NOT actual ? 'recent' THEN RAISE EXCEPTION 'Recent unanswered inquiry missing'; END IF;
 IF NOT actual ? 'boundary' THEN RAISE EXCEPTION 'Exactly 14-day-old inquiry missing'; END IF;
 IF actual ? 'old' THEN RAISE EXCEPTION 'Older inquiry leaked into digest'; END IF;
 IF actual ? 'answered' THEN RAISE EXCEPTION 'Answered inquiry leaked into digest'; END IF;
 IF actual ? 'closed' THEN RAISE EXCEPTION 'Closed inquiry leaked into digest'; END IF;
 IF actual ? 'future' THEN RAISE EXCEPTION 'Future inquiry leaked into digest'; END IF;
 IF NOT actual ? 'inactive_offer' THEN RAISE EXCEPTION 'Inactive offer incorrectly counts as answer'; END IF;
 IF actual <> '["boundary","inactive_offer","recent"]'::jsonb THEN RAISE EXCEPTION 'Blank, deduplication or ordering regression: %', actual; END IF;
END $test$;
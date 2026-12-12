CREATE TABLE public.engagement_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bride_first_name text NOT NULL CHECK (char_length(btrim(bride_first_name)) BETWEEN 1 AND 30),
  bride_last_name text NOT NULL DEFAULT '' CHECK (char_length(bride_last_name) <= 40),
  groom_first_name text NOT NULL CHECK (char_length(btrim(groom_first_name)) BETWEEN 1 AND 30),
  groom_last_name text NOT NULL DEFAULT '' CHECK (char_length(groom_last_name) <= 40),
  mobile_image_url text NOT NULL CHECK (char_length(mobile_image_url) <= 4096),
  desktop_image_url text NOT NULL CHECK (char_length(desktop_image_url) <= 4096),
  published_at timestamptz NOT NULL DEFAULT now(),
  communication_id uuid REFERENCES public.event_communications(id) ON DELETE SET NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX engagement_announcements_published_idx ON public.engagement_announcements (published_at DESC);
CREATE INDEX engagement_announcements_communication_idx ON public.engagement_announcements (communication_id);

GRANT SELECT ON public.engagement_announcements TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.engagement_announcements TO authenticated;
GRANT ALL ON public.engagement_announcements TO service_role;

ALTER TABLE public.engagement_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY engagement_announcements_public_read ON public.engagement_announcements
  FOR SELECT TO anon
  USING (published_at <= now() AND published_at > now() - interval '1 month');

CREATE POLICY engagement_announcements_member_read ON public.engagement_announcements
  FOR SELECT TO authenticated
  USING ((published_at <= now() AND published_at > now() - interval '1 month')
    OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY engagement_announcements_admin_insert ON public.engagement_announcements
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY engagement_announcements_admin_update ON public.engagement_announcements
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY engagement_announcements_admin_delete ON public.engagement_announcements
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
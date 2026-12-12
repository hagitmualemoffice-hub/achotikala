import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { brideEmail, congratulationsLabel, engagementContactHref, engagementAlt, isEngagementVisible, type EngagementAnnouncement } from "@/lib/engagement";

/** Engagement announcements from the last month; the area disappears when there are none. */
export default function EngagementAnnouncements() {
  const { data } = useQuery({
    queryKey: ["engagement-announcements", "public"],
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async () => {
      const since = new Date();
      since.setMonth(since.getMonth() - 1);
      const { data, error } = await supabase
        .from("engagement_announcements")
        .select("id,bride_first_name,bride_last_name,groom_first_name,groom_last_name,bride_email,mobile_image_url,desktop_image_url,published_at")
        .gt("published_at", since.toISOString())
        .order("published_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return (data ?? []) as EngagementAnnouncement[];
    },
  });
  const items = (data ?? []).filter(item => isEngagementVisible(item.published_at));
  if (!items.length) return null;
  return (
    <section id="engagements" className="w-full py-14 md:py-16 px-[42px] md:px-6 bg-background" dir="rtl">
      <div className="w-full max-w-5xl mx-auto">
        <h2 className="text-foreground text-[1.75rem] md:text-5xl font-light leading-tight mb-6 md:mb-10">מודעות מאורסים</h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 text-right">
          {items.map(item => (
            <li key={item.id} className="min-w-0 overflow-hidden rounded-2xl shadow-sm">
              <picture>
                <source media="(min-width: 768px)" srcSet={item.desktop_image_url} />
                <img src={item.mobile_image_url} alt={engagementAlt(item)} loading="lazy" className="block w-full h-auto aspect-[942/1920] md:aspect-[1883/1920]" />
              </picture>
              {brideEmail(item.bride_email) && <div className="space-y-2 border border-t-0 border-border bg-card p-4 text-sm">
                <p className="text-muted-foreground">{congratulationsLabel}</p>
                <a href={engagementContactHref(item.bride_email)} dir="ltr" className="inline-block max-w-full break-all text-primary underline underline-offset-4">{brideEmail(item.bride_email)}</a>
              </div>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

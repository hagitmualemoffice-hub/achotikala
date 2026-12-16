# Roadmap

- [x] Events administration: "ייפתח בקרוב" chip and placement after the nearest event for not_open registration (events page and homepage); bold/subheading marks with editor buttons and preview; image crop for every event; compact card showing only title, date and a short line (Hagit's choice), rest on click. 11 unit tests passed; browser check with stubbed rows passed on desktop/mobile cards, dialog and signed-in editor without saving. No real event changed. Offline release still pending below.

- [x] Add Hagit's shared text/link signature to event, system, engagement and recurring mailing-list emails and previews, with supplied Google signup/Yodaat installer links, existing fixed Achoti Kalah installer and confirmed removal link. Both existing senders deployed with final URLs; 20 tests passed and authenticated actual system-email preview checked without save/send. Personal welcome replies unchanged. Preview build OK; no real email sent or external installer downloaded. Separate offline v24 release remains pending below.

- [ ] Offline v24 refresh: Hagit approved two magazine PDFs moving to CDN assets (12,454,439 bytes removed; both clicked/downloaded byte-identical). Updated snapshot 46 events/35 posts/43 images. Built/packed v24 with previous v23 parts retained; 518 unique parts passed local validation, file:// network-off fresh install/reload passed with boot verified. Primary GitHub published commit e767d52b0756fc1fc5cc5ead452099b55e6a708e with all 632 blob hashes verified, primary CDN manifest.js/json and all 518 unique parts now verified byte-exact v24 after purge; legacy CDN still returns v23. STOP: legacy remote remains at 0fd1f483, awaiting platform sync after this turn; do not replace Drive before both CDN channels verify. Four Drive files unchanged; full CDN verification and actual upgrades remain pending. Rev13 test initially used a new title absent from v23; corrected test locator but no rerun against stale legacy channel.

- [x] Limit “אולי את מכירה?” to open, unanswered inquiries submitted within the preceding 14 days through the existing shared RPC (automatic/manual/test/preview). Migration includes passing regression checks that execute its actual selection against in-memory fixtures: recent/exact boundary, old/future exclusion, active answer/closed exclusion, inactive offer, trimming and deduplication. No private messages inspected or emails sent.

- [x] Add optional bride congratulations email in new/existing announcement administration, homepage mailto contact, prepared mailing and direct WhatsApp text. Eight helper/rule tests passed; authenticated browser with mocked rows verified save/reload, existing draft body preservation and unchanged subject, public desktop/mobile link and omission without email. Schema constraint verified; no real announcement or email changed/sent. Frontend awaits publication; offline release remains blocked by the legacy 50MB package ceiling and the unresolved distribution separation.

- [x] Add physical venue accessibility mark selected per event in administration, shared across all event-card variants and details. Four confirmation/backward-compatibility tests passed. Authenticated browser with mocked event requests verified save/reload; desktop/mobile cards and details verified, no real event marked accessible. Offline preflight stopped: legacy public repository reports 58,291KB, above jsDelivr’s 50MB package ceiling; cached v23 manifest and one part currently return 200, which does not verify a new release. No offline publication or Drive replacement performed.

- [x] Refine engagement announcements: subject exactly "יש לנו כלה ❤️" without names, portrait-only WhatsApp image in both announcement management and linked system-message drafts, and right-aligned two-column desktop homepage grid (single card stays right). Browser checks used mocked announcement/draft rows: verified existing draft subject update, downloaded 942×1920 WebP from both share paths, desktop three-card rows/single card and mobile no overflow. Two existing tests passed and build OK; no emails sent. Offline distribution remains blocked by the existing legacy CDN package limit below.

- [x] Engagement announcements: admin screen with bride/groom names drawn on Hagit's two supplied artworks (mobile and desktop), homepage area (Hagit chose homepage) showing announcements for one month from publication, and a prepared system-message mailing draft that still needs the usual send confirmation. Verified with a TEST announcement: previews match the samples, mailing draft opened with the names, signed-out homepage showed it at 1280 and 390, removal through the screen; test rows, draft and images deleted. Two rule tests passed, build OK. No email sent; not published; offline release not attempted (existing CDN blocker).

- [x] Add two recurring system-email drafts (Ruhama Thursday 20:00 Israel time and live unanswered inquiry names Saturday 21:00 confirmed by Hagit), 26KB clean WebP artwork, configurable frequency/count/end/pause, hourly authenticated callback and existing Gmail Bcc waves. Verified authenticated real draft save/reload, future test schedule activation/pause/reload, both rendered emails and all 26 live waiting names, invalid cron 401 and authenticated idle 200. Both real drafts remain disabled, no email sent; test draft removed. Existing admin-only offline CDN package-size blocker remains; no offline release attempted past that blocker.

- [x] Fix system-message entry to open the latest broadcast-ready announcement or an empty new mailing instead of the personal welcome; add explicit new-mail and personal-welcome actions and label saved drafts by delivery type. Eighteen tests passed; authenticated real draft save/reload and confirmation for 313 of 626 recipients verified, then canceled; temporary draft deleted and zero page errors. Welcome-only restrictions and the disabled automatic reply unchanged; no email sent. Admin-only change; offline distribution remains blocked by the existing CDN limit below.

- [x] Switch off the welcome automatic reply at Hagit's request: she now answers incoming mail herself with a Gmail template. The 30-minute scheduler job was unscheduled and verified absent; the reply function and its once-per-conversation log stay in place so it can be re-enabled on request. Never run both at once.

- [x] Add the supplied fertility introduction and gentle flower to the welcome email; unify information-card heading fonts. Saved draft read-back and authenticated preview verified: both paragraphs visible, card heading/body use Heebo/Arial, flower and pink section render cleanly. Six tests passed; shared Gmail senders and automatic reply redeployed. No email sent or offline files changed.
- [x] Add supplied welcome information email to the existing Gmail communications portal with event styling, editable buttons, pink sections and direct fertility link. Authenticated save/reload verified, 28 tests passed; no email sent or Liba publication. Welcome broadcast blocked in UI and sender; no website signup trigger added.
- [x] Activate the welcome automatic reply for every incoming human email to achotikala.libi@gmail.com, with no subject filtering. The mailbox is linked as its own connection so the event mailbox sender is untouched; a new log table records each answered message and the sender function claims a message before sending, so a message, conversation or sender inside two weeks is never answered twice. Bounces, auto-replies, mailing lists and our own mailbox are skipped. Checked every 30 minutes (48 runs/day; told Hagit the cadence and cost). Twenty-one server tests passed; a real internal test message was answered in its own thread with the welcome email, then all test messages and the log row were removed. Website signup and broadcast stay excluded. Offline distribution still blocked by the existing legacy CDN package-size issue.

- [ ] Complete offline v23 release: refreshed 44 events/30 posts/33 images, built/packed and locally verified 487 unique parts; file:// fresh install loaded current homepage/Vayetze with network blocked and no runtime errors. Published both GitHub channels with 609 blob hashes verified before activation; primary jsDelivr manifest.js/json and all 487 parts byte-exact. STOPPED at legacy jsDelivr HTTP 403: repository exceeds its 50MB package limit. Four Drive files unchanged; post-CDN installer rebuild, Drive replacement/public download verification and actual rev13/rev14 upgrades not performed. Blocker: the legacy repository must fit jsDelivr's limit without changing the existing launcher/chunk/manifest format.

- [x] Refine homepage need names/tints, normalize course cover height, keep latest personal post first with song summaries, and replace medicine/matchmaking/business/Shabbat popup photos (69–119KB WebP, no women in matchmaking/business). Six tests passed; real desktop/mobile cards, four dialogs, Vayetze first on right, all three event covers at 192px, no overflow/page errors and build OK verified. Not published; offline release still depends on the existing snapshot/CDN blockers below.

- [x] Homepage "מה את צריכה היום?" needs strip below upcoming events: six featured cards, expandable to eleven, per-need popup and "ספרי לנו" closing area. Tailored popup images created for ליווי בנהיגה and קהילת העצמאיות (52KB and 72KB WebP). Verified 6 cards then 11 after expansion, closing area, popup with image, Escape/X close, contact popup, mobile single column; four data tests passed and build OK.

- [x] Show three latest published posts on the homepage by publication date and stop unrelated default articles flashing on individual post pages; verified real latest slugs, delayed loading without old content, correct article read-back and missing-post state; three lifecycle/order tests passed. Offline remains blocked by the existing incomplete release tasks below.

- [x] Share event cards between homepage and events page, hide homepage winter-course badge/title suffix and display existing prices including ₪220 for the course; verified three cards at 942/390, course detail dialog and no page errors; five date tests passed. Offline remains blocked by the existing incomplete release tasks below.

- [x] Move the magazine immediately before the podcast and show three nearest upcoming events before the homepage benefits section; verified at 942px and 390px, three real events, event anchors and all-events navigation, no overflow; five date/recurrence tests passed. Offline distribution remains blocked by the existing incomplete release tasks below; no offline files changed.

- [ ] Fix the desktop WhatsApp send so it looks like the email: WhatsApp on the computer currently opens with the text only, while the logo+cover picture sits behind a separate download. Make the branded picture reach the conversation in one obvious action (pending Batya's answer on which part looks wrong).

- [x] Add supplied Vayetze personal post in full (14 paragraphs, exact text verified), summary subtitle, 253KB pink watercolor WebP asset and homepage shortcut. Verified CMS save/read-back, desktop/mobile shortcut navigation, complete article, cover decode and no page errors. Offline distribution remains blocked by the existing snapshot/CDN release issues below; no offline files or release commands changed/run.

- [x] Add admin system announcements using existing communication drafts, Gmail Bcc waves and community system space. Verified authenticated save/reload, compressed WebP upload, Liba title/image read-back, repeat publication retaining one post/image, desktop WhatsApp direct text link and image download, mobile drawer and unconfirmed send rejection. Twenty-three tests passed; TEST draft/post/hearts/media/storage cleaned. No email or WhatsApp delivery sent/verified; frontend unpublished. Offline releases remain blocked by the existing snapshot/CDN issues below.

- [x] Medicine fridge step 1: public row directory, anonymous upload/request/private manage link, 17 review-pending draft catalog entries and fuzzy matching, admin queue/listings/catalog, separate RLS-protected data and approved hashed abuse limits. Verified anonymous private reads return [] and direct writes/RPC fail 401, real TEST_ upload/request/admin reserve/remove/catalog/handle/manage-close, 360/390 mobile rows and fixed form actions. Eighteen client and ten server tests pass; test listings/contacts/requests/catalog name/counters all deleted and verified zero. Preview build OK; no publish or offline/scripts changes. Real NetFree and external WhatsApp app handoff remain unverified.

- [x] Prevent old static blog posts flashing before live posts load in the homepage link and blog lists. Two loading lifecycle tests passed; delayed real requests verified on homepage, blog and personal listing, with no old title before current content; preview build OK. Offline release remains blocked by stale stored content below.

- [x] Create and publish a matching watercolor sukkah illustration for the existing Sukkot personal post (72KB WebP); verified cover loading and rendering at 1280px and 360px. Offline content release remains blocked below and has not been resumed.

- [x] Publish the full supplied Toldot/Rivka personal post in the existing CMS with a 41KB WebP copy of the existing growth illustration; feature it in the homepage quick link. Verified full text, image loading, personal listing and homepage navigation at 1280px and 360px; preview build OK.
- [ ] Release the Rivka post offline: v23 build/pack/local chunk checks passed, but content verification found the existing offline snapshot omitted toldot-rivka. STOPPED before publishing to either GitHub channel or replacing Drive files; generated release outputs discarded to preserve the previous channel. Blocker: the stored offline content must be refreshed before rebuilding and verifying fresh-install/runtime/CDN/Drive/upgrades.

- [x] Add Tickchak/email registration selection with the email address on a mailto button. Nineteen tests passed; authenticated save/select/reload and deployed sender status verified, temporary drafts removed, no email sent; senders redeployed and preview build OK.
- [ ] Complete offline v22 (supersedes v21): build/pack/local verification passed (452 unique parts, zero problems); the network-blocked installer check was invalid because the mounted file displayed as source text. Primary GitHub push succeeded (8030a1959960fdee9e65435f9ae29ba8963e89a3), but publisher timed out during CDN purge, so STOPPED per release policy. Both CDN channels, legacy sync, four Drive replacements/download verification and upgrade checks remain undone. Drive files unchanged.

- [x] Make the Tickchak registration link optional in event communications: no link means no registration button in the email preview, the sent email and the WhatsApp text, and sending/test sends are no longer blocked. Server still rejects a filled but invalid link. Nine tests passed, both senders redeployed, empty-link status check returned the full 623-name audience and an unconfirmed send stayed blocked at 409; temp draft removed.

- [x] Fix WhatsApp sharing hanging on image/clipboard requests: preload with cancellation, preserve native user activation, and provide an immediately accessible text/image fallback.

- [x] Allow administrators to choose one email-test destination independently of the connected Gmail account; validate the address in the screen and sender, preserving the older-client default.

- [x] Add admin-only event communication drafts, editable subject/title/body, branded event preview, compressed logos, direct Tickchak links and manual WhatsApp sharing; Gmail linked and test-only sender deployed. Three tests and authenticated draft save/reload/restore passed; no campaign sent.
- [x] Event emails now send to the site's verified mailing list in hidden copy (Bcc), capped at 450 per message and repeated in same-day waves until everyone has it; every email carries a remove-from-list link that only takes effect after the address confirms through its emailed link. Preview send to the connected mailbox, the full confirm flow and the wave math were verified, and test rows were removed.
- [ ] Sending at a chosen clock time is still manual: the requested date saves on the draft but nothing fires automatically. Existing app-email service must not be used for promotional campaigns.

- [x] Add winter course series within existing event management and calendar; published חופשיה לנוע with הודיה יהוד, Mondays 20:00–21:15, 2026-11-09 through 2027-01-09, supplied venue/phone and compressed cover. Three recurrence tests passed; public desktop/mobile/details, authenticated date save/reload/restore and rendered image verified; preview build OK.
- [x] Events page: removed section headings, merged regular events and winter series into one mixed grid with regular events leading, and aligned the whole page flush right with the title. Verified card order and right-edge alignment at 1280/950/390; offline release not requested.

- [x] Offline v21 attempt superseded by v22 above; v21 Drive files were never updated.

- [x] Mobile directories: floating add, one-row search/filter icon/view; fixed drawer actions; balanced forum spacing and flush sticky header. Authenticated mobile screens and add/filter drawers checked; action bounds stayed unchanged after scrolling in Baar, Places, Inquiries and Apartments; five identity tests passed and preview build OK.
- [x] Offline v20 attempt superseded by v21 above; v20 Drive files were never updated.

- [x] Release offline v19: build/pack/local and network-blocked fresh-install checks passed; both GitHub/jsDelivr channels serve matching v19 manifests and 436 unique parts with zero problems; all four fixed Drive installers uploaded and publicly downloaded (16,392,936 bytes each, MD5 b237668bd45f9df8dabe7596674ba2f3, embedded v19); actual rev13 legacy/rev14 primary launchers upgraded seeded v18 to v19, retained v18 backup and passed health checks without runtime errors. Manifest, packaging, chunking and launcher unchanged.

- [x] Match directory plus to primary pink, move apartment personal ads into filters, remove Baar Daily Baar controls, and align expanding searches immediately after add. Verified all four authenticated screens and personal ads dialog; build OK. Offline release not requested.

- [x] Make inquiries five cards per desktop row and reserve helper/avatar/cancellation space; verified five populated cards per row, aligned help/update buttons and no button movement when reserved slots fill. Help dialog opens; no help submitted. Offline release not requested.

- [x] Unify directory headings/info, circular red add controls, dropdown filters and card/list selectors across Baar, Places, Inquiries and Apartments; verified authenticated info/add dialogs, filters, populated apartment rows and mobile layout. Offline release not requested.

- [x] Remove inquiry side columns and forum category strip; compact view switch; fix forum navigation from inquiries and mobile forum label.

- [x] Implement reversible Liba full-name posting experiment with backend enforcement, independent announcement control and per-member response summary.
- [x] Verify nickname history preservation, authenticated posts/comments/replies, direct nickname rejection, automatic announcement and per-member dismissal/response counts; clean up test content and restore inactive settings. Offline UI has not been released; stale clients are covered by server enforcement.

- [x] Unify Liba popups as Wolt-style mobile drawers with stable top/content/bottom regions and preserve every popup's text.
- [x] Add custom floral illustration accents to the Daily Baar entry, sidebar card, and completion/share state only.
- [x] Prioritize relevant open inquiries on the Daily Baar completion screen and reuse the existing filtered inquiries flow.
- [x] Keep every Liba popup action area fixed with balanced bottom spacing, and limit Daily Baar preferences to one filter type.
- [x] Emphasize the Daily Baar boy card, place four actions in one bottom row, and add a shared proposal contact to every boy card.
- [x] Allow a Daily Baar member adding boy details to recommend him in the same form.

- [x] Refine Daily Baar: pink hearts, replayable card and thinking option, dedicated settings, age range, and every-other-day default popup.

- [x] Move all emoji choices into the reactions panel.
- [x] Keep mobile feed titles on one line.
- [x] Build the two-line mobile compact layout.
- [x] Persist the selected feed layout.
- [x] Keep phone back navigation inside Liba when closing a post.
- [x] Standardize reactions on posts, comments, and nested replies with removable selections.
- [x] Re-encode the 29 referenced oversized images according to the approved plan.
- [x] Update local imports, hosted asset pointers, database cover references, and offline media mappings.
- [x] Verify desktop/mobile visuals, final payload reduction, and a clean build without publishing.
- [x] Build the dedicated בירורים space inside ליבה from the approved brief and visual reference.
- [x] Add numbered pagination, stronger names, photo status, and colorful chips to the באר list.
- [x] Add unified mobile bottom navigation across all Liba screens.
- [x] Add fixed mobile create buttons for forum, Baar, Places, and inquiries.
- [x] Simplify mobile search/view/filter controls and hide authorized intro copy.
- [x] Align forum comment counts left on mobile.
- [x] Verify all Liba mobile screens and clean build.
- [x] Make the mobile inbox and conversation layout feel closer to WhatsApp.
- [x] Restrict post and comment action menus to each woman’s own content on mobile.
- [x] Show post creation time, using short Hebrew time labels without the word "לפני".
- [x] Remove decorative space icons wherever the space name is already written.
- [x] Add gentle WhatsApp-like transitions between the feed, posts, and mobile drawers.
- [x] Finish mobile reply fields with auto-growth and compact arrow send buttons.
- [x] Build a complete post footer with reactions, comment count, avatars, and a reply action.
- [x] Move the live quick-look section below the mobile feed and link the top-bar shortcut to it.
- [x] Stack two upcoming events and show two narrow inquiry cards with a link for more.
- [x] Keep the post composer’s space selector inline and make drawer action bars sticky.
- [x] Expand and reorganize the reactions panel into a wider multi-row picker.
- [x] Allow a sender to delete her own private chat message securely.
- [x] Make Enter add a new line in private chat; send only from the send button.
- [x] Show notifications in a mobile drawer containing notifications only.
- [x] Open messages without personal-area tabs; keep saved items in the personal area.
- [x] Put chat immediately after the forum in mobile navigation, remove personal area there, and replace top chat with My Heart.
- [x] Differentiate members with identical first names using stable colors and two initials when available.
- [x] Keep the inquiry help button outlined until help was offered, then show it filled, on mobile and desktop.
- [x] Make quick-look counters open their content and clear after viewing.
- [x] Carry shared mobile behavior fixes into desktop views where applicable.
- [x] Maintain four fixed public Google Drive install files and update all four together on every publish.
- [x] Restore desktop chat links in the top bar and sidebar before community tools.
- [x] Show persistent side alerts for unread private messages, including after returning to the site.
- [x] Send private chat with Enter on desktop while keeping button-only sending on mobile.
- [x] Compact the desktop chat layout and remove the pink outline from sent bubbles.
- [x] Centralize and persist Liba authentication/access until explicit sign-out.
- [x] Keep approved screens available during temporary network loss across mobile and desktop.
- [x] Verify navigation, offline behavior, and explicit sign-out cache clearing.
- [x] Allow email-code sign-in for manually approved Liba access requests.
- [x] Make the offline build command reliable and complete a clean local package verification.
- [x] Show desktop system notifications for new Liba chat messages while the site is in the background.
- [x] Remove the unused white strip below mobile chat and let the conversation use all space above navigation.
- [x] Make tapping Chat in the mobile navigation always return to the full conversations list.
- [x] Keep the mobile post publish action visible in a WhatsApp-style sticky bottom bar.
- [x] Keep Hey Liba only on the main community space.
- [x] Preserve a separate unsent chat draft for every conversation.
- [x] Standardize gentle popup motion and left-side close controls across mobile and desktop.
- [x] Pin the mobile chat composer directly above navigation without page-scroll movement.
- [x] Remove the post composer back action and keep its strong pink publish action at the bottom.
- [x] Match the Baar add form to the unified composer drawer with a sticky pink action and no bottom cancel.
- [x] Match the Places add form to the unified composer drawer with a sticky pink action and no bottom cancel.
- [x] Match the Apartments add form to the unified composer drawer with a sticky pink action and no bottom cancel.
- [x] Keep the Baar and Places mobile drawers open and fully interactive while typing.
- [x] Make the offline Liba access-request form open reliably.
- [x] Convert the existing Liba quiz into an inactive reusable managed template with scheduling controls.
- [x] Add reusable managed announcement/event content with cover, title, body, scheduling, manual removal, and community comments.
- [x] Show active announcements as temporary top feed tabs and create the Sukkot save-the-date for one day after the correct cover is supplied.
- [x] Verify admin management, automatic expiry, member reading/comments, and mobile/desktop presentation; keep the offline release unpublished.
- [x] Offline: events, blog and songs load live with last-known cache + baked fallback (unreleased).
- [x] Release offline v13 — superseded by verified v18 release.
- [x] Move offline updates to a dedicated repository — completed before v18.
- [ ] Investigate "email not found" for NetFree users with evidence.
- [x] Baar "ההשתדלות היומית" — card including recommendations, settings and sidebar access built.
- [x] Offline v18 released: both channels, 4 Drive links, rev13/rev14 upgrades verified.

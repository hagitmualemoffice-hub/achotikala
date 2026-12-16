ALTER TABLE public.events_db
  ADD COLUMN IF NOT EXISTS card_compact boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS card_summary text;
ALTER TABLE public.events_db
  ADD CONSTRAINT events_db_card_summary_length CHECK (card_summary IS NULL OR char_length(card_summary) <= 300);
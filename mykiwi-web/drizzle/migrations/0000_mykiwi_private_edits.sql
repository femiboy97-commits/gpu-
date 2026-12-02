CREATE TABLE public.website_edits (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, page_url text NOT NULL CHECK (length(page_url) <= 2048), selector text NOT NULL CHECK (length(selector) BETWEEN 1 AND 1000), replacement text NOT NULL CHECK (length(replacement) <= 10000), enabled boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id, page_url, selector));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.website_edits TO authenticated;
GRANT ALL ON public.website_edits TO service_role;
ALTER TABLE public.website_edits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own edits" ON public.website_edits FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Create own edits" ON public.website_edits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update own edits" ON public.website_edits FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Delete own edits" ON public.website_edits FOR DELETE TO authenticated USING (auth.uid() = user_id);
ALTER PUBLICATION supabase_realtime ADD TABLE public.website_edits;
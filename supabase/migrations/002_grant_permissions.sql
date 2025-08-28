-- Grant permissions to anon role for public access
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON public.profiles TO anon;

-- Grant permissions to authenticated role for full access
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON public.profiles TO authenticated;
GRANT ALL PRIVILEGES ON public.journal_entries TO authenticated;
GRANT ALL PRIVILEGES ON public.mood_entries TO authenticated;
GRANT ALL PRIVILEGES ON public.tags TO authenticated;
GRANT ALL PRIVILEGES ON public.journal_entry_tags TO authenticated;

-- Grant sequence permissions for UUID generation
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;
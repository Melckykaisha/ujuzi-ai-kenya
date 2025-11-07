-- Make profile builder fields nullable since they're collected after signup
ALTER TABLE public.profiles 
  ALTER COLUMN university DROP NOT NULL,
  ALTER COLUMN degree DROP NOT NULL,
  ALTER COLUMN graduation_year DROP NOT NULL,
  ALTER COLUMN career_goal DROP NOT NULL,
  ALTER COLUMN target_industry DROP NOT NULL,
  ALTER COLUMN timeframe DROP NOT NULL;
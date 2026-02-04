-- First, let's check the current skills column type and update if needed
-- We need to store skills with proficiency as JSONB instead of text array

-- Add a new column for skills with proficiency
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS skills_with_proficiency JSONB DEFAULT '[]'::jsonb;

-- Create an index for better query performance on skills_with_proficiency
CREATE INDEX IF NOT EXISTS idx_profiles_skills_proficiency ON public.profiles USING GIN (skills_with_proficiency);
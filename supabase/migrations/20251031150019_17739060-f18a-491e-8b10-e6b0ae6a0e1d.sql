-- Create profiles table for one-time profile completion
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Academic Information
  university TEXT NOT NULL,
  degree TEXT NOT NULL,
  graduation_year TEXT NOT NULL,
  gpa TEXT,
  
  -- Skills and Interests
  skills TEXT[] NOT NULL DEFAULT '{}',
  interests TEXT[] NOT NULL DEFAULT '{}',
  
  -- Career Goals
  career_goal TEXT NOT NULL,
  target_industry TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  
  -- Metadata
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view only their own profile
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Users can insert their own profile (only once due to UNIQUE constraint)
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Policy: Prevent updates to enforce one-time completion
-- No UPDATE policy = no updates allowed
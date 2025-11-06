-- Add name fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN full_name TEXT NOT NULL DEFAULT 'User',
ADD COLUMN email TEXT;

-- Update existing profiles to have a default name
UPDATE public.profiles SET full_name = 'User' WHERE full_name IS NULL;
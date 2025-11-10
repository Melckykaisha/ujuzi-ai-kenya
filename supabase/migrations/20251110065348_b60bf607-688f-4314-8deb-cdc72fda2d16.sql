-- Create careers table with Kenyan context
CREATE TABLE public.careers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  required_skills text[] NOT NULL DEFAULT '{}',
  typical_degrees text[] NOT NULL DEFAULT '{}',
  salary_range text,
  kenyan_companies text[] NOT NULL DEFAULT '{}',
  description text,
  growth_outlook text,
  category text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.careers ENABLE ROW LEVEL SECURITY;

-- Allow public read access to careers data
CREATE POLICY "Anyone can view careers" 
ON public.careers 
FOR SELECT 
USING (true);

-- Create index for better search performance
CREATE INDEX idx_careers_category ON public.careers(category);
CREATE INDEX idx_careers_growth ON public.careers(growth_outlook);
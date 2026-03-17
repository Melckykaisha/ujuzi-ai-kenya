
-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS: users can read their own roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admin-only stats view function
CREATE OR REPLACE FUNCTION public.admin_get_stats()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT json_build_object(
    'total_users', (SELECT COUNT(*) FROM auth.users),
    'new_users_today', (SELECT COUNT(*) FROM auth.users WHERE created_at >= CURRENT_DATE),
    'new_users_week', (SELECT COUNT(*) FROM auth.users WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'),
    'completed_profiles', (SELECT COUNT(*) FROM public.profiles WHERE university IS NOT NULL AND degree IS NOT NULL),
    'total_conversations', (SELECT COUNT(*) FROM public.conversations),
    'total_messages', (SELECT COUNT(*) FROM public.conversation_messages),
    'active_ai_users', (SELECT COUNT(DISTINCT user_id) FROM public.conversations WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'),
    'expired_conversations', (SELECT COUNT(*) FROM public.conversations WHERE expires_at < now()),
    'top_skills', (
      SELECT json_agg(row_to_json(s))
      FROM (
        SELECT unnest(skills) AS skill, COUNT(*) AS count
        FROM public.profiles
        WHERE array_length(skills, 1) > 0
        GROUP BY skill
        ORDER BY count DESC
        LIMIT 10
      ) s
    ),
    'recent_profiles', (
      SELECT json_agg(row_to_json(p))
      FROM (
        SELECT full_name, email, created_at
        FROM public.profiles
        ORDER BY created_at DESC
        LIMIT 10
      ) p
    ),
    'recent_conversations', (
      SELECT json_agg(row_to_json(c))
      FROM (
        SELECT title, created_at
        FROM public.conversations
        ORDER BY created_at DESC
        LIMIT 10
      ) c
    )
  ) INTO result;

  RETURN result;
END;
$$;

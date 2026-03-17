
-- 1. Add status column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- 2. Create activity_logs table
CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action text NOT NULL,
  details text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Users can view their own logs
CREATE POLICY "Users can view own activity logs" ON public.activity_logs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert own logs
CREATE POLICY "Users can insert own activity logs" ON public.activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Admins can view all activity logs
CREATE POLICY "Admins can view all activity logs" ON public.activity_logs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 3. Admin RLS: allow admins to read all profiles
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 4. Admin RLS: allow admins to update all profiles (for blocking)
CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 5. Admin RLS: allow admins to delete profiles
CREATE POLICY "Admins can delete profiles" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 6. Admin function to delete a user completely
CREATE OR REPLACE FUNCTION public.admin_delete_user(_target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Delete activity logs
  DELETE FROM public.activity_logs WHERE user_id = _target_user_id;
  -- Delete conversation messages (via conversations)
  DELETE FROM public.conversation_messages WHERE conversation_id IN (
    SELECT id FROM public.conversations WHERE user_id = _target_user_id
  );
  -- Delete conversations
  DELETE FROM public.conversations WHERE user_id = _target_user_id;
  -- Delete work experiences
  DELETE FROM public.work_experiences WHERE user_id = _target_user_id;
  -- Delete recommendations
  DELETE FROM public.user_recommendations WHERE user_id = _target_user_id;
  -- Delete user roles
  DELETE FROM public.user_roles WHERE user_id = _target_user_id;
  -- Delete profile
  DELETE FROM public.profiles WHERE user_id = _target_user_id;
  -- Delete auth user
  DELETE FROM auth.users WHERE id = _target_user_id;
END;
$$;

-- 7. Admin function to block/unblock user
CREATE OR REPLACE FUNCTION public.admin_set_user_status(_target_user_id uuid, _status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF _status NOT IN ('active', 'blocked') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  UPDATE public.profiles SET status = _status WHERE user_id = _target_user_id;
END;
$$;

-- 8. Admin function to get all users
CREATE OR REPLACE FUNCTION public.admin_get_users()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result JSON;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT json_agg(row_to_json(u))
  INTO result
  FROM (
    SELECT
      p.user_id,
      p.full_name,
      p.email,
      p.status,
      p.created_at,
      CASE WHEN p.university IS NOT NULL AND p.degree IS NOT NULL THEN true ELSE false END AS profile_completed
    FROM public.profiles p
    LEFT JOIN public.user_roles ur ON ur.user_id = p.user_id AND ur.role = 'admin'
    WHERE ur.id IS NULL
    ORDER BY p.created_at DESC
  ) u;

  RETURN COALESCE(result, '[]'::json);
END;
$$;

-- 9. Admin function to get activity logs
CREATE OR REPLACE FUNCTION public.admin_get_activity_logs(_limit int DEFAULT 50)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result JSON;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT json_agg(row_to_json(a))
  INTO result
  FROM (
    SELECT
      al.id,
      al.user_id,
      al.action,
      al.details,
      al.created_at,
      p.full_name,
      p.email
    FROM public.activity_logs al
    LEFT JOIN public.profiles p ON p.user_id = al.user_id
    ORDER BY al.created_at DESC
    LIMIT _limit
  ) a;

  RETURN COALESCE(result, '[]'::json);
END;
$$;

-- 10. Update admin_get_stats to include blocked users
CREATE OR REPLACE FUNCTION public.admin_get_stats()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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
    'blocked_users', (SELECT COUNT(*) FROM public.profiles WHERE status = 'blocked'),
    'active_users', (SELECT COUNT(*) FROM public.profiles WHERE status = 'active'),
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

-- 11. Function to log activity (callable from edge functions or client)
CREATE OR REPLACE FUNCTION public.log_activity(_action text, _details text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.activity_logs (user_id, action, details)
  VALUES (auth.uid(), _action, _details);
END;
$$;

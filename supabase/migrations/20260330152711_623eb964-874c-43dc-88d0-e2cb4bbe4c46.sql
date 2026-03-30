
-- Trigger: log when a profile is created or updated
CREATE OR REPLACE FUNCTION public.log_profile_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_logs (user_id, action, details)
    VALUES (NEW.user_id, 'profile_created', 'Profile created for ' || COALESCE(NEW.full_name, 'User'));
  ELSIF TG_OP = 'UPDATE' THEN
    -- Only log meaningful updates (not status changes by admin)
    IF OLD.skills IS DISTINCT FROM NEW.skills THEN
      INSERT INTO public.activity_logs (user_id, action, details)
      VALUES (NEW.user_id, 'skills_updated', 'Skills updated');
    END IF;
    IF (OLD.university IS DISTINCT FROM NEW.university) OR (OLD.degree IS DISTINCT FROM NEW.degree) THEN
      INSERT INTO public.activity_logs (user_id, action, details)
      VALUES (NEW.user_id, 'profile_updated', 'Profile details updated');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_log_profile_activity
  AFTER INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_profile_activity();

-- Trigger: log when a conversation is started
CREATE OR REPLACE FUNCTION public.log_conversation_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.activity_logs (user_id, action, details)
  VALUES (NEW.user_id, 'conversation_started', 'Conversation: ' || COALESCE(NEW.title, 'New Conversation'));
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_log_conversation_activity
  AFTER INSERT ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.log_conversation_activity();

-- Trigger: log when a message is sent
CREATE OR REPLACE FUNCTION public.log_message_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.sender = 'user' THEN
    INSERT INTO public.activity_logs (user_id, action, details)
    VALUES (
      (SELECT user_id FROM public.conversations WHERE id = NEW.conversation_id),
      'message_sent',
      'Message sent in conversation'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_log_message_activity
  AFTER INSERT ON public.conversation_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.log_message_activity();

-- Backfill: create activity logs from existing data
INSERT INTO public.activity_logs (user_id, action, details, created_at)
SELECT user_id, 'profile_created', 'Profile created for ' || full_name, created_at
FROM public.profiles
ON CONFLICT DO NOTHING;

INSERT INTO public.activity_logs (user_id, action, details, created_at)
SELECT user_id, 'conversation_started', 'Conversation: ' || title, created_at
FROM public.conversations
ON CONFLICT DO NOTHING;

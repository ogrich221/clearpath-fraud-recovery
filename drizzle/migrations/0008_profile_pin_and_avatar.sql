ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_pin text NOT NULL DEFAULT '' CHECK (profile_pin = '' OR profile_pin ~ '^[0-9]{6}$'),
  ADD COLUMN IF NOT EXISTS avatar_url text NOT NULL DEFAULT '';

GRANT UPDATE (full_name, phone, country, notify_case_updates, notify_messages, profile_pin, avatar_url) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  raw_pin text := coalesce(NEW.raw_user_meta_data ->> 'profile_pin', '');
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, country, profile_pin, approved_at)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''), 100),
    left(coalesce(NEW.raw_user_meta_data ->> 'phone', ''), 30),
    left(coalesce(NEW.raw_user_meta_data ->> 'country', ''), 60),
    CASE WHEN raw_pin ~ '^[0-9]{6}$' THEN raw_pin ELSE '' END,
    CASE WHEN (NEW.raw_user_meta_data ->> 'invited_by_admin') = 'true' THEN now() ELSE NULL END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_profile_pin(_pin text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.suspended_at IS NULL
      AND p.approved_at IS NOT NULL
      AND p.profile_pin ~ '^[0-9]{6}$'
      AND p.profile_pin = _pin
  );
$function$;

REVOKE EXECUTE ON FUNCTION public.verify_profile_pin(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.verify_profile_pin(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.client_access_status()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT COALESCE(
    (
      SELECT jsonb_build_object(
        'approved', (p.approved_at IS NOT NULL),
        'suspended', (p.suspended_at IS NOT NULL),
        'has_pin', (p.profile_pin ~ '^[0-9]{6}$')
      )
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
    ),
    jsonb_build_object('approved', false, 'suspended', false, 'has_pin', false)
  );
$function$;

-- Storage bucket for client profile pictures
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-avatars', 'profile-avatars', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read profile avatars'
  ) THEN
    CREATE POLICY "Public read profile avatars"
      ON storage.objects FOR SELECT TO public
      USING (bucket_id = 'profile-avatars');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Clients manage own profile avatar'
  ) THEN
    CREATE POLICY "Clients manage own profile avatar"
      ON storage.objects FOR ALL TO authenticated
      USING (
        bucket_id = 'profile-avatars'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      )
      WITH CHECK (
        bucket_id = 'profile-avatars'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
END $$;

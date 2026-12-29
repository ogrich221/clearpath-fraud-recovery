CREATE OR REPLACE FUNCTION public.admin_gate()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT jsonb_build_object(
    'has_role', public.has_role((SELECT auth.uid()), 'admin'),
    'email_confirmed', coalesce((
      SELECT u.email_confirmed_at IS NOT NULL
      FROM auth.users u
      WHERE u.id = (SELECT auth.uid())
    ), false),
    'has_factor', public.is_admin(),
    'verified', public.is_admin()
  )
$$;
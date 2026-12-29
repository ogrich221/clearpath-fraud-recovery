CREATE OR REPLACE FUNCTION public.mfa_satisfied()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT coalesce((
    SELECT u.email_confirmed_at IS NOT NULL
    FROM auth.users u
    WHERE u.id = (SELECT auth.uid())
  ), false)
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.suspended_at IS NOT NULL
  );
$function$;
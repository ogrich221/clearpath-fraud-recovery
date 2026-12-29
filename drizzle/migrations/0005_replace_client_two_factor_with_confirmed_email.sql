CREATE OR REPLACE FUNCTION public.mfa_satisfied() RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce((
    SELECT u.email_confirmed_at IS NOT NULL
    FROM auth.users u
    WHERE u.id = (SELECT auth.uid())
  ), false);
$$;

COMMENT ON FUNCTION public.mfa_satisfied() IS 'DEPRECATED NAME: client row access requires a confirmed email address; two-factor authentication is not required.';
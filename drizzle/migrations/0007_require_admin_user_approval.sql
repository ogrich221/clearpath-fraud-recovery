ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Existing accounts created before this rule remain approved; new self-registered accounts start pending.
UPDATE public.profiles
SET approved_at = COALESCE(approved_at, created_at)
WHERE approved_at IS NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, country, approved_at)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''), 100),
    left(coalesce(NEW.raw_user_meta_data ->> 'phone', ''), 30),
    left(coalesce(NEW.raw_user_meta_data ->> 'country', ''), 60),
    CASE WHEN (NEW.raw_user_meta_data ->> 'invited_by_admin') = 'true' THEN now() ELSE NULL END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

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
  AND (
    EXISTS (
      SELECT 1 FROM public.user_roles r
      WHERE r.user_id = (SELECT auth.uid()) AND r.role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.suspended_at IS NULL
        AND p.approved_at IS NOT NULL
    )
  );
$function$;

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
        'suspended', (p.suspended_at IS NOT NULL)
      )
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
    ),
    jsonb_build_object('approved', false, 'suspended', false)
  );
$function$;

REVOKE EXECUTE ON FUNCTION public.client_access_status() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.client_access_status() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_list_users(_search text, _status text, _limit int, _offset int)
RETURNS TABLE (id uuid, full_name text, email text, country text, phone text, status text, created_at timestamptz, total bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, x.full_name, x.email, x.country, x.phone, x.status, x.created_at, count(*) OVER () AS total
  FROM (
    SELECT p.id, p.full_name, u.email::text AS email, p.country, p.phone, p.created_at,
      CASE
        WHEN p.suspended_at IS NOT NULL THEN 'suspended'
        WHEN EXISTS (SELECT 1 FROM public.account_requests a WHERE a.user_id = p.id AND a.status = 'pending') THEN 'deletion_requested'
        WHEN u.invited_at IS NOT NULL AND u.last_sign_in_at IS NULL THEN 'invited'
        WHEN u.email_confirmed_at IS NULL THEN 'unconfirmed'
        WHEN p.approved_at IS NULL THEN 'pending_approval'
        ELSE 'active'
      END AS status
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role = 'admin')
  ) x
  WHERE (_search = '' OR position(lower(_search) IN lower(x.full_name || ' ' || x.email || ' ' || x.country)) > 0)
    AND (_status = '' OR x.status = _status)
  ORDER BY x.created_at DESC, x.id
  LIMIT least(greatest(_limit, 1), 5000) OFFSET greatest(_offset, 0)
$$;

CREATE OR REPLACE FUNCTION public.admin_overview() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles p
      WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role = 'admin')),
    'pending_approvals', (SELECT count(*) FROM public.profiles p
      JOIN auth.users u ON u.id = p.id
      WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role = 'admin')
        AND p.suspended_at IS NULL
        AND p.approved_at IS NULL
        AND u.email_confirmed_at IS NOT NULL
        AND NOT (u.invited_at IS NOT NULL AND u.last_sign_in_at IS NULL)),
    'open_cases', (SELECT count(*) FROM public.cases WHERE status <> 'closed'),
    'awaiting_action', (SELECT count(*) FROM public.cases WHERE status IN ('submitted','under_review')),
    'unanswered_messages', (SELECT count(*) FROM (
      SELECT DISTINCT ON (m.case_id) m.sender FROM public.case_messages m ORDER BY m.case_id, m.created_at DESC, m.id DESC
    ) latest WHERE latest.sender = 'client'),
    'open_complaints', (SELECT count(*) FROM public.complaints WHERE status <> 'resolved'),
    'pending_deletions', (SELECT count(*) FROM public.account_requests WHERE status = 'pending')
  )
$$;

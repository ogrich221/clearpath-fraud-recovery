CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
-- Only one administrator can exist.
CREATE UNIQUE INDEX user_roles_single_admin_idx ON public.user_roles (role) WHERE role = 'admin';
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Administrator = has the role, passed two-factor in this session, and did so within the last 12 hours.
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.has_role((SELECT auth.uid()), 'admin')
    AND coalesce((SELECT auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
    AND coalesce((
      SELECT max((e ->> 'timestamp')::bigint)
      FROM jsonb_array_elements(coalesce((SELECT auth.jwt()) -> 'amr', '[]'::jsonb)) e
      WHERE e ->> 'method' = 'totp'
    ), 0) > extract(epoch FROM now()) - 43200
$$;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_gate() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'has_role', public.has_role((SELECT auth.uid()), 'admin'),
    'has_factor', EXISTS (
      SELECT 1 FROM auth.mfa_factors f WHERE f.user_id = (SELECT auth.uid()) AND f.status = 'verified'
    ),
    'verified', public.is_admin()
  )
$$;
REVOKE EXECUTE ON FUNCTION public.admin_gate() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_gate() TO authenticated, service_role;

-- The one email address allowed to become the administrator. Set from the backend only.
CREATE TABLE public.admin_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  admin_email text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_config TO service_role;
ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.grant_configured_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.admin_config c WHERE lower(c.admin_email) = lower(NEW.email))
     AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.grant_configured_admin() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_confirmed_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_configured_admin();

-- Additions to existing tables
ALTER TABLE public.profiles ADD COLUMN suspended_at timestamptz, ADD COLUMN suspended_reason text;
ALTER TABLE public.case_steps ADD COLUMN kind text NOT NULL DEFAULT 'task' CHECK (kind IN ('task','document_request'));
ALTER TABLE public.case_invoices ADD COLUMN refunded_on date, ADD COLUMN refund_reason text;
ALTER TABLE public.account_requests ADD COLUMN resolved_at timestamptz, ADD COLUMN resolution_note text;

-- Evidence for every status change
CREATE TABLE public.case_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  from_status text NOT NULL,
  to_status text NOT NULL,
  evidence text NOT NULL CHECK (char_length(evidence) BETWEEN 10 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_status_history_case_id_idx ON public.case_status_history (case_id, created_at DESC);
GRANT ALL ON public.case_status_history TO service_role;
ALTER TABLE public.case_status_history ENABLE ROW LEVEL SECURITY;

-- Private notes
CREATE TABLE public.case_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_notes_case_id_idx ON public.case_notes (case_id, created_at DESC);
GRANT ALL ON public.case_notes TO service_role;
ALTER TABLE public.case_notes ENABLE ROW LEVEL SECURITY;

-- Complaints register
CREATE TABLE public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('CMP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  complainant_name text NOT NULL CHECK (char_length(complainant_name) BETWEEN 1 AND 100),
  complainant_contact text NOT NULL DEFAULT '' CHECK (char_length(complainant_contact) <= 255),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  received_on date NOT NULL DEFAULT current_date,
  due_on date,
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 4000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved')),
  resolution text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX complaints_status_idx ON public.complaints (status, received_on DESC);
CREATE INDEX complaints_user_id_idx ON public.complaints (user_id);
GRANT ALL ON public.complaints TO service_role;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER complaints_set_updated_at BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Backup codes (only a one-way hash is stored)
CREATE TABLE public.admin_backup_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  code_hash text NOT NULL UNIQUE,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_backup_codes_user_id_idx ON public.admin_backup_codes (user_id);
GRANT ALL ON public.admin_backup_codes TO service_role;
ALTER TABLE public.admin_backup_codes ENABLE ROW LEVEL SECURITY;

-- Audit log: append-only, each entry sealed to the previous one
CREATE TABLE public.admin_audit_log (
  seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  admin_id uuid,
  action text NOT NULL CHECK (char_length(action) BETWEEN 1 AND 60),
  target_type text NOT NULL DEFAULT '',
  target_id text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  prev_hash text NOT NULL DEFAULT '',
  row_hash text NOT NULL DEFAULT ''
);
CREATE INDEX admin_audit_log_created_at_idx ON public.admin_audit_log (created_at DESC);
GRANT SELECT, INSERT ON public.admin_audit_log TO service_role;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.admin_audit_hash(_prev text, r public.admin_audit_log) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT encode(sha256(convert_to(
    _prev || '|' || to_char(r.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US') || '|' ||
    coalesce(r.admin_id::text, '') || '|' || r.action || '|' || r.target_type || '|' || r.target_id || '|' ||
    r.reason || '|' || r.detail::text, 'UTF8')), 'hex')
$$;

CREATE OR REPLACE FUNCTION public.admin_audit_seal() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  previous text;
BEGIN
  PERFORM pg_advisory_xact_lock(748201935);
  SELECT a.row_hash INTO previous FROM public.admin_audit_log a ORDER BY a.seq DESC LIMIT 1;
  NEW.created_at := clock_timestamp();
  NEW.prev_hash := coalesce(previous, '');
  NEW.row_hash := public.admin_audit_hash(NEW.prev_hash, NEW);
  RETURN NEW;
END;
$$;
CREATE TRIGGER admin_audit_log_seal BEFORE INSERT ON public.admin_audit_log
  FOR EACH ROW EXECUTE FUNCTION public.admin_audit_seal();

CREATE OR REPLACE FUNCTION public.admin_audit_block_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  RAISE EXCEPTION 'The audit log cannot be changed or deleted.';
END;
$$;
CREATE TRIGGER admin_audit_log_no_change BEFORE UPDATE OR DELETE ON public.admin_audit_log
  FOR EACH ROW EXECUTE FUNCTION public.admin_audit_block_change();
CREATE TRIGGER admin_audit_log_no_truncate BEFORE TRUNCATE ON public.admin_audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION public.admin_audit_block_change();

CREATE OR REPLACE FUNCTION public.admin_audit_verify() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  r public.admin_audit_log;
  previous text := '';
  checked bigint := 0;
BEGIN
  FOR r IN SELECT * FROM public.admin_audit_log ORDER BY seq LOOP
    IF r.prev_hash <> previous OR r.row_hash <> public.admin_audit_hash(previous, r) THEN
      RETURN jsonb_build_object('ok', false, 'checked', checked, 'broken_at', r.seq);
    END IF;
    previous := r.row_hash;
    checked := checked + 1;
  END LOOP;
  RETURN jsonb_build_object('ok', true, 'checked', checked, 'broken_at', NULL);
END;
$$;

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
    'open_cases', (SELECT count(*) FROM public.cases WHERE status <> 'closed'),
    'awaiting_action', (SELECT count(*) FROM public.cases WHERE status IN ('submitted','under_review')),
    'unanswered_messages', (SELECT count(*) FROM (
      SELECT DISTINCT ON (m.case_id) m.sender FROM public.case_messages m ORDER BY m.case_id, m.created_at DESC, m.id DESC
    ) latest WHERE latest.sender = 'client'),
    'open_complaints', (SELECT count(*) FROM public.complaints WHERE status <> 'resolved'),
    'pending_deletions', (SELECT count(*) FROM public.account_requests WHERE status = 'pending')
  )
$$;

CREATE OR REPLACE FUNCTION public.admin_conversations()
RETURNS TABLE (case_id uuid, reference text, client_name text, last_body text, last_sender text, last_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT latest.case_id, c.reference, p.full_name, latest.body, latest.sender, latest.created_at
  FROM (
    SELECT DISTINCT ON (m.case_id) m.case_id, m.body, m.sender, m.created_at
    FROM public.case_messages m ORDER BY m.case_id, m.created_at DESC, m.id DESC
  ) latest
  JOIN public.cases c ON c.id = latest.case_id
  JOIN public.profiles p ON p.id = c.user_id
  ORDER BY (latest.sender = 'client') DESC, latest.created_at DESC
  LIMIT 500
$$;

REVOKE EXECUTE ON FUNCTION public.admin_audit_verify() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_list_users(text, text, int, int) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_overview() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_conversations() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_audit_seal() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_audit_verify() TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_list_users(text, text, int, int) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_overview() TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_conversations() TO service_role;
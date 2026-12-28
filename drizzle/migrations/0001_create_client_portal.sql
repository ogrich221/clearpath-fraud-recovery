CREATE OR REPLACE FUNCTION public.mfa_satisfied() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce((SELECT auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
    OR NOT EXISTS (
      SELECT 1 FROM auth.mfa_factors f
      WHERE f.user_id = (SELECT auth.uid()) AND f.status = 'verified'
    );
$$;
REVOKE EXECUTE ON FUNCTION public.mfa_satisfied() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mfa_satisfied() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 100),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30),
  country text NOT NULL DEFAULT '' CHECK (char_length(country) <= 60),
  notify_case_updates boolean NOT NULL DEFAULT true,
  notify_messages boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, country, notify_case_updates, notify_messages) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients update their own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()))
  WITH CHECK (id = (SELECT auth.uid()));
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, country)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''), 100),
    left(coalesce(NEW.raw_user_meta_data ->> 'phone', ''), 30),
    left(coalesce(NEW.raw_user_meta_data ->> 'country', ''), 60)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Cases
CREATE TABLE public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reference text NOT NULL UNIQUE DEFAULT ('FR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  scam_type text NOT NULL CHECK (char_length(scam_type) <= 60),
  incident_date date,
  amount_lost numeric(14,2) CHECK (amount_lost >= 0),
  currency text NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 2000),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','evidence_needed','filed','awaiting_response','closed')),
  officer_name text,
  officer_role text,
  agreed_fee text,
  date_reported timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cases_user_id_idx ON public.cases (user_id, date_reported DESC);
GRANT SELECT ON public.cases TO authenticated;
GRANT INSERT (user_id, scam_type, incident_date, amount_lost, currency, summary) ON public.cases TO authenticated;
GRANT ALL ON public.cases TO service_role;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own cases" ON public.cases FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients submit their own case" ON public.cases FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE TRIGGER cases_set_updated_at BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Next steps
CREATE TABLE public.case_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  detail text,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_steps_case_id_idx ON public.case_steps (case_id);
CREATE INDEX case_steps_user_id_idx ON public.case_steps (user_id);
GRANT SELECT ON public.case_steps TO authenticated;
GRANT ALL ON public.case_steps TO service_role;
ALTER TABLE public.case_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own next steps" ON public.case_steps FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));

-- Documents
CREATE TABLE public.case_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.cases(id) ON DELETE SET NULL,
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 200),
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  mime_type text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_documents_user_id_idx ON public.case_documents (user_id, created_at DESC);
CREATE INDEX case_documents_case_id_idx ON public.case_documents (case_id);
GRANT SELECT, INSERT, DELETE ON public.case_documents TO authenticated;
GRANT ALL ON public.case_documents TO service_role;
ALTER TABLE public.case_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own documents" ON public.case_documents FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients add their own documents" ON public.case_documents FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied())
    AND storage_path LIKE (SELECT auth.uid())::text || '/%'
  );
CREATE POLICY "Clients delete their own documents" ON public.case_documents FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));

-- Messages
CREATE TABLE public.case_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender text NOT NULL DEFAULT 'client' CHECK (sender IN ('client','officer')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_messages_case_id_idx ON public.case_messages (case_id, created_at);
CREATE INDEX case_messages_user_id_idx ON public.case_messages (user_id);
GRANT SELECT ON public.case_messages TO authenticated;
GRANT INSERT (case_id, user_id, body) ON public.case_messages TO authenticated;
GRANT ALL ON public.case_messages TO service_role;
ALTER TABLE public.case_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own messages" ON public.case_messages FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients send messages on their own case" ON public.case_messages FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied())
    AND case_id IN (SELECT c.id FROM public.cases c WHERE c.user_id = (SELECT auth.uid()))
  );

-- Invoices and receipts
CREATE TABLE public.case_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('invoice','receipt')),
  number text NOT NULL,
  description text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due','paid','refunded','cancelled')),
  issued_on date NOT NULL DEFAULT current_date,
  due_on date,
  paid_on date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_invoices_case_id_idx ON public.case_invoices (case_id);
CREATE INDEX case_invoices_user_id_idx ON public.case_invoices (user_id, issued_on DESC);
GRANT SELECT ON public.case_invoices TO authenticated;
GRANT ALL ON public.case_invoices TO service_role;
ALTER TABLE public.case_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own invoices" ON public.case_invoices FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));

-- Account deletion requests
CREATE TABLE public.account_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'account_deletion' CHECK (kind IN ('account_deletion')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','declined')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX account_requests_user_id_idx ON public.account_requests (user_id, created_at DESC);
GRANT SELECT ON public.account_requests TO authenticated;
GRANT INSERT (user_id, kind) ON public.account_requests TO authenticated;
GRANT ALL ON public.account_requests TO service_role;
ALTER TABLE public.account_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own account requests" ON public.account_requests FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients create their own account requests" ON public.account_requests FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));

-- Activity log
CREATE TABLE public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN (
    'signed_in','signed_out','password_changed','two_factor_enabled','two_factor_disabled','data_downloaded',
    'profile_updated','claim_submitted','document_uploaded','document_deleted','message_sent','deletion_requested'
  )),
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_user_id_idx ON public.activity_log (user_id, created_at DESC);
GRANT SELECT ON public.activity_log TO authenticated;
GRANT INSERT (user_id, action) ON public.activity_log TO authenticated;
GRANT ALL ON public.activity_log TO service_role;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read their own activity" ON public.activity_log FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients record their own account events" ON public.activity_log FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND action IN ('signed_in','signed_out','password_changed','two_factor_enabled','two_factor_disabled','data_downloaded')
  );

CREATE OR REPLACE FUNCTION public.log_activity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_TABLE_NAME = 'profiles' THEN
    INSERT INTO public.activity_log (user_id, action) VALUES (NEW.id, 'profile_updated');
  ELSIF TG_TABLE_NAME = 'cases' THEN
    INSERT INTO public.activity_log (user_id, action, detail) VALUES (NEW.user_id, 'claim_submitted', NEW.reference);
  ELSIF TG_TABLE_NAME = 'case_documents' AND TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_log (user_id, action, detail) VALUES (NEW.user_id, 'document_uploaded', NEW.file_name);
  ELSIF TG_TABLE_NAME = 'case_documents' AND TG_OP = 'DELETE' THEN
    IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = OLD.user_id) THEN
      INSERT INTO public.activity_log (user_id, action, detail) VALUES (OLD.user_id, 'document_deleted', OLD.file_name);
    END IF;
  ELSIF TG_TABLE_NAME = 'case_messages' THEN
    IF NEW.sender = 'client' THEN
      INSERT INTO public.activity_log (user_id, action) VALUES (NEW.user_id, 'message_sent');
    END IF;
  ELSIF TG_TABLE_NAME = 'account_requests' THEN
    INSERT INTO public.activity_log (user_id, action) VALUES (NEW.user_id, 'deletion_requested');
  END IF;
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.log_activity() FROM public, anon, authenticated;
CREATE TRIGGER profiles_log_activity AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER cases_log_activity AFTER INSERT ON public.cases FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER case_documents_log_activity AFTER INSERT OR DELETE ON public.case_documents FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER case_messages_log_activity AFTER INSERT ON public.case_messages FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER account_requests_log_activity AFTER INSERT ON public.account_requests FOR EACH ROW EXECUTE FUNCTION public.log_activity();

-- Private files: each client reaches only the folder named after their own account
CREATE POLICY "Clients read their own case files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'case-documents' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients upload their own case files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'case-documents' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text AND (SELECT public.mfa_satisfied()));
CREATE POLICY "Clients delete their own case files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'case-documents' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text AND (SELECT public.mfa_satisfied()));
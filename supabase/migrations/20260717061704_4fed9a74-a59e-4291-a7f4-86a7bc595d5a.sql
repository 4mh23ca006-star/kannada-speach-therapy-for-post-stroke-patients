CREATE OR REPLACE FUNCTION public.ensure_patient_profile(_name text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  current_email text;
  clean_name text;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT email INTO current_email
  FROM auth.users
  WHERE id = current_user_id;

  clean_name := COALESCE(NULLIF(trim(_name), ''), split_part(COALESCE(current_email, 'User'), '@', 1), 'User');

  INSERT INTO public.user_roles (user_id, role)
  VALUES (current_user_id, 'patient')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.patients (id, name, email)
  VALUES (current_user_id, clean_name, COALESCE(current_email, ''))
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(NULLIF(public.patients.name, ''), EXCLUDED.name),
    email = COALESCE(NULLIF(public.patients.email, ''), EXCLUDED.email),
    updated_at = now();
END;
$$;

DROP FUNCTION IF EXISTS public.ensure_app_user_profile(public.app_role, text);

REVOKE ALL ON FUNCTION public.ensure_patient_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_patient_profile(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.ensure_patient_profile(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_patient_profile(text) TO service_role;
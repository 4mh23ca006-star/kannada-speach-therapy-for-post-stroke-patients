CREATE OR REPLACE FUNCTION public.ensure_app_user_profile(_role public.app_role, _name text DEFAULT NULL)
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
  VALUES (current_user_id, _role)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF _role = 'patient' THEN
    INSERT INTO public.patients (id, name, email)
    VALUES (current_user_id, clean_name, COALESCE(current_email, ''))
    ON CONFLICT (id) DO UPDATE SET
      name = COALESCE(NULLIF(public.patients.name, ''), EXCLUDED.name),
      email = COALESCE(NULLIF(public.patients.email, ''), EXCLUDED.email),
      updated_at = now();
  ELSIF _role = 'therapist' THEN
    INSERT INTO public.therapist_profiles (id, name, email, role)
    VALUES (current_user_id, clean_name, current_email, 'Speech-Language Pathologist')
    ON CONFLICT (id) DO UPDATE SET
      name = COALESCE(NULLIF(public.therapist_profiles.name, ''), EXCLUDED.name),
      email = COALESCE(NULLIF(public.therapist_profiles.email, ''), EXCLUDED.email),
      updated_at = now();
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_app_user_profile(public.app_role, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_app_user_profile(public.app_role, text) TO service_role;
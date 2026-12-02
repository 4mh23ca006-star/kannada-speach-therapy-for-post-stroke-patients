
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_role app_role;
BEGIN
  user_role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'patient');

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, user_role)
  ON CONFLICT DO NOTHING;

  IF user_role = 'patient' THEN
    INSERT INTO public.patients (id, name, email, age, condition, preferred_language)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
      NEW.email,
      NULLIF(NEW.raw_user_meta_data->>'age', '')::INT,
      COALESCE(NEW.raw_user_meta_data->>'condition', 'Post-stroke aphasia'),
      NULLIF(NEW.raw_user_meta_data->>'preferred_language', '')
    )
    ON CONFLICT DO NOTHING;
  ELSIF user_role = 'therapist' THEN
    INSERT INTO public.therapist_profiles (id, name, email, role)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
      NEW.email,
      'Speech-Language Pathologist'
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;

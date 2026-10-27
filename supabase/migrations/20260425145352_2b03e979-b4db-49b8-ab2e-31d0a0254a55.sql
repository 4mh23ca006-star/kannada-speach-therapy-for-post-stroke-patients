
-- Roles enum and user_roles table (security best-practice)
CREATE TYPE public.app_role AS ENUM ('patient', 'therapist');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Therapists can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'therapist'));

-- Patients table linked to auth users
CREATE TABLE public.patients (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  age INT,
  condition TEXT DEFAULT 'Post-stroke aphasia',
  therapist_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view their own profile"
ON public.patients FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Patients can update their own profile"
ON public.patients FOR UPDATE
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Patients can insert their own profile"
ON public.patients FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Therapists can view all patients"
ON public.patients FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'therapist'));

-- Therapy sessions
CREATE TABLE public.therapy_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  end_time TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.therapy_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view their own sessions"
ON public.therapy_sessions FOR SELECT TO authenticated
USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert their own sessions"
ON public.therapy_sessions FOR INSERT TO authenticated
WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update their own sessions"
ON public.therapy_sessions FOR UPDATE TO authenticated
USING (auth.uid() = patient_id);

CREATE POLICY "Therapists can view all sessions"
ON public.therapy_sessions FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'therapist'));

-- Speech attempts
CREATE TABLE public.speech_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.therapy_sessions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  exercise_text TEXT NOT NULL,
  category TEXT NOT NULL,
  spoken_text TEXT,
  accuracy_score INT,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  feedback_text TEXT,
  tips JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.speech_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view their own attempts"
ON public.speech_attempts FOR SELECT TO authenticated
USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert their own attempts"
ON public.speech_attempts FOR INSERT TO authenticated
WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Therapists can view all attempts"
ON public.speech_attempts FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'therapist'));

-- Trigger: auto-create patient profile + role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role app_role;
BEGIN
  user_role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'patient');

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, user_role)
  ON CONFLICT DO NOTHING;

  IF user_role = 'patient' THEN
    INSERT INTO public.patients (id, name, email, age, condition)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
      NEW.email,
      NULLIF(NEW.raw_user_meta_data->>'age', '')::INT,
      COALESCE(NEW.raw_user_meta_data->>'condition', 'Post-stroke aphasia')
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

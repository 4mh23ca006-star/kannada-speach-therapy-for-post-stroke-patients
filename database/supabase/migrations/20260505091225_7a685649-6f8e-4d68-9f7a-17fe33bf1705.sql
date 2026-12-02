-- Therapist directory
CREATE TABLE IF NOT EXISTS public.therapist_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role TEXT,
  phone TEXT,
  email TEXT,
  hours TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.therapist_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view therapists"
ON public.therapist_profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Therapists manage therapist profiles"
ON public.therapist_profiles FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'therapist'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'therapist'::app_role));

CREATE TRIGGER trg_therapist_profiles_updated
BEFORE UPDATE ON public.therapist_profiles
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Patient -> assigned therapist
ALTER TABLE public.patients
ADD COLUMN IF NOT EXISTS assigned_therapist_id UUID REFERENCES public.therapist_profiles(id) ON DELETE SET NULL;

-- Seed three default therapists
INSERT INTO public.therapist_profiles (name, role, phone, email, hours, bio) VALUES
('Dr. Yashaswini', 'Lead Speech-Language Pathologist · AIISH Mysore', '+91 98452 23344', 'yashaswini@aiishmysore.in', 'Mon–Sat · 10:00 AM – 4:00 PM', 'Lead SLP specializing in post-stroke aphasia recovery.'),
('Dr. Anitha Rao', 'Senior Speech-Language Pathologist', '+91 98450 12345', 'anitha.rao@aiishmysore.in', 'Mon–Fri · 9:00 AM – 1:00 PM', 'Senior SLP with 15+ years in Kannada speech rehabilitation.'),
('Dr. Prakash Kumar', 'Clinical Speech Therapist', '+91 98861 67890', 'prakash.k@aiishmysore.in', 'Mon–Sat · 2:00 PM – 6:00 PM', 'Clinical therapist focused on oral-motor and articulation.')
ON CONFLICT DO NOTHING;
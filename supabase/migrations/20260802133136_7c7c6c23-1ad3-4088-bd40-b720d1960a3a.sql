CREATE TABLE IF NOT EXISTS public.therapist_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  therapist_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  score numeric,
  max_score numeric,
  severity text,
  notes text,
  language text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.therapist_assessments TO authenticated;
GRANT ALL ON public.therapist_assessments TO service_role;

ALTER TABLE public.therapist_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Therapists manage their own assessments"
ON public.therapist_assessments FOR ALL TO authenticated
USING (auth.uid() = therapist_id)
WITH CHECK (auth.uid() = therapist_id);

CREATE POLICY "Patients can view assessments about them"
ON public.therapist_assessments FOR SELECT TO authenticated
USING (auth.uid() = patient_id);

CREATE INDEX IF NOT EXISTS idx_therapist_assessments_patient ON public.therapist_assessments(patient_id);
CREATE INDEX IF NOT EXISTS idx_therapist_assessments_therapist ON public.therapist_assessments(therapist_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_therapist_assessments_updated_at ON public.therapist_assessments;
CREATE TRIGGER update_therapist_assessments_updated_at
BEFORE UPDATE ON public.therapist_assessments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.therapist_assessments REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.therapist_assessments;
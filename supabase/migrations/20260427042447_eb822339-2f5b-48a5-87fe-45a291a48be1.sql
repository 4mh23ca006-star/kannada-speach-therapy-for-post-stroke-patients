-- Patient medical fields
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS medical_history TEXT,
  ADD COLUMN IF NOT EXISTS allergies TEXT,
  ADD COLUMN IF NOT EXISTS treatment_plan TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact TEXT,
  ADD COLUMN IF NOT EXISTS date_of_birth DATE;

-- Appointments
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Therapy Session',
  notes TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  mode TEXT NOT NULL DEFAULT 'video' CHECK (mode IN ('video','in_person','phone')),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled','no_show','in_waiting_room','in_progress')),
  meeting_room_id TEXT,
  patient_joined_at TIMESTAMPTZ,
  therapist_joined_at TIMESTAMPTZ,
  reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start ON public.appointments(start_time);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients view own appointments" ON public.appointments FOR SELECT TO authenticated USING (auth.uid() = patient_id);
CREATE POLICY "Therapists view all appointments" ON public.appointments FOR SELECT TO authenticated USING (has_role(auth.uid(),'therapist'));
CREATE POLICY "Therapists manage appointments" ON public.appointments FOR ALL TO authenticated USING (has_role(auth.uid(),'therapist')) WITH CHECK (has_role(auth.uid(),'therapist'));
CREATE POLICY "Patients update own appointment status" ON public.appointments FOR UPDATE TO authenticated USING (auth.uid() = patient_id) WITH CHECK (auth.uid() = patient_id);

-- SOAP notes
CREATE TABLE IF NOT EXISTS public.soap_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  therapist_id UUID NOT NULL,
  subjective TEXT,
  objective TEXT,
  assessment TEXT,
  plan TEXT,
  signed BOOLEAN NOT NULL DEFAULT false,
  signed_at TIMESTAMPTZ,
  signature_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_soap_patient ON public.soap_notes(patient_id);

ALTER TABLE public.soap_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients view own signed notes" ON public.soap_notes FOR SELECT TO authenticated USING (auth.uid() = patient_id AND signed = true);
CREATE POLICY "Therapists view all notes" ON public.soap_notes FOR SELECT TO authenticated USING (has_role(auth.uid(),'therapist'));
CREATE POLICY "Therapists manage notes" ON public.soap_notes FOR ALL TO authenticated USING (has_role(auth.uid(),'therapist')) WITH CHECK (has_role(auth.uid(),'therapist'));

-- Intake assessments
CREATE TABLE IF NOT EXISTS public.intake_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('PHQ9','GAD7','intake')),
  responses JSONB NOT NULL,
  score INT,
  severity TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_intake_patient ON public.intake_assessments(patient_id);

ALTER TABLE public.intake_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients manage own assessments" ON public.intake_assessments FOR ALL TO authenticated USING (auth.uid() = patient_id) WITH CHECK (auth.uid() = patient_id);
CREATE POLICY "Therapists view all assessments" ON public.intake_assessments FOR SELECT TO authenticated USING (has_role(auth.uid(),'therapist'));

-- Secure messages
CREATE TABLE IF NOT EXISTS public.secure_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('patient','therapist')),
  content TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_messages_patient ON public.secure_messages(patient_id, created_at DESC);

ALTER TABLE public.secure_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients view own thread" ON public.secure_messages FOR SELECT TO authenticated USING (auth.uid() = patient_id);
CREATE POLICY "Patients send to own thread" ON public.secure_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = patient_id AND auth.uid() = sender_id AND sender_role = 'patient');
CREATE POLICY "Therapists view all threads" ON public.secure_messages FOR SELECT TO authenticated USING (has_role(auth.uid(),'therapist'));
CREATE POLICY "Therapists send messages" ON public.secure_messages FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'therapist') AND auth.uid() = sender_id AND sender_role = 'therapist');
CREATE POLICY "Patients mark read" ON public.secure_messages FOR UPDATE TO authenticated USING (auth.uid() = patient_id) WITH CHECK (auth.uid() = patient_id);

-- updated_at triggers
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_appointments_updated ON public.appointments;
CREATE TRIGGER trg_appointments_updated BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_soap_updated ON public.soap_notes;
CREATE TRIGGER trg_soap_updated BEFORE UPDATE ON public.soap_notes FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.secure_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
CREATE TABLE public.practice_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  therapist_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Weekly Plan',
  days JSONB NOT NULL DEFAULT '[]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT true,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.practice_plans TO authenticated;
GRANT ALL ON public.practice_plans TO service_role;

ALTER TABLE public.practice_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients view own plans"
  ON public.practice_plans FOR SELECT TO authenticated
  USING (patient_id = auth.uid() OR has_role(auth.uid(), 'therapist'::app_role));

CREATE POLICY "Therapists manage plans"
  ON public.practice_plans FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'therapist'::app_role))
  WITH CHECK (has_role(auth.uid(), 'therapist'::app_role));

CREATE TRIGGER practice_plans_touch
  BEFORE UPDATE ON public.practice_plans
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  kind TEXT NOT NULL DEFAULT 'practice',
  title TEXT NOT NULL,
  body TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminders TO authenticated;
GRANT ALL ON public.reminders TO service_role;

ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients view own reminders"
  ON public.reminders FOR SELECT TO authenticated
  USING (patient_id = auth.uid() OR has_role(auth.uid(), 'therapist'::app_role));

CREATE POLICY "Patients dismiss own reminders"
  ON public.reminders FOR UPDATE TO authenticated
  USING (patient_id = auth.uid())
  WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Therapists manage reminders"
  ON public.reminders FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'therapist'::app_role))
  WITH CHECK (has_role(auth.uid(), 'therapist'::app_role));

CREATE POLICY "Patients create own reminders"
  ON public.reminders FOR INSERT TO authenticated
  WITH CHECK (patient_id = auth.uid());

CREATE INDEX reminders_patient_scheduled_idx ON public.reminders (patient_id, scheduled_at);
CREATE INDEX practice_plans_patient_idx ON public.practice_plans (patient_id, active);
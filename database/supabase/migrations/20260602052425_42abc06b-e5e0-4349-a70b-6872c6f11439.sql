CREATE TABLE public.agent_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID,
  agent_kind TEXT NOT NULL,
  payload JSONB NOT NULL,
  prompt TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.agent_insights TO authenticated;
GRANT ALL ON public.agent_insights TO service_role;

ALTER TABLE public.agent_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients view own insights"
  ON public.agent_insights FOR SELECT TO authenticated
  USING (patient_id = auth.uid() OR has_role(auth.uid(), 'therapist'::app_role));

CREATE POLICY "Patients insert own insights"
  ON public.agent_insights FOR INSERT TO authenticated
  WITH CHECK (patient_id = auth.uid() OR has_role(auth.uid(), 'therapist'::app_role));

CREATE INDEX idx_agent_insights_patient_kind ON public.agent_insights(patient_id, agent_kind, created_at DESC);
CREATE TABLE public.practice_words (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_by UUID NOT NULL,
  target_patient_id UUID,
  word TEXT NOT NULL,
  transliteration TEXT,
  translation TEXT,
  emoji TEXT DEFAULT '📝',
  category TEXT DEFAULT 'words',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.practice_words ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Therapists manage practice words"
ON public.practice_words FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'therapist'))
WITH CHECK (public.has_role(auth.uid(), 'therapist') AND auth.uid() = created_by);

CREATE POLICY "Patients view assigned or global words"
ON public.practice_words FOR SELECT TO authenticated
USING (target_patient_id IS NULL OR target_patient_id = auth.uid());

CREATE TRIGGER trg_practice_words_updated
BEFORE UPDATE ON public.practice_words
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX idx_practice_words_target ON public.practice_words(target_patient_id);
CREATE TABLE public.notification_preferences (
  user_id UUID NOT NULL PRIMARY KEY,
  messages_enabled BOOLEAN NOT NULL DEFAULT true,
  assessments_enabled BOOLEAN NOT NULL DEFAULT true,
  reminders_enabled BOOLEAN NOT NULL DEFAULT true,
  progress_enabled BOOLEAN NOT NULL DEFAULT true,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  toast_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT false,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT false,
  quiet_hours_start SMALLINT,
  quiet_hours_end SMALLINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own prefs read" ON public.notification_preferences FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'therapist'));
CREATE POLICY "own prefs write" ON public.notification_preferences FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own prefs update" ON public.notification_preferences FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "own prefs delete" ON public.notification_preferences FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE TRIGGER trg_notification_preferences_updated BEFORE UPDATE ON public.notification_preferences FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.notification_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  therapist_id UUID NOT NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  tone_en TEXT,
  tone_kn TEXT,
  next_steps_en JSONB NOT NULL DEFAULT '[]'::jsonb,
  next_steps_kn JSONB NOT NULL DEFAULT '[]'::jsonb,
  closing_en TEXT,
  closing_kn TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (therapist_id, category, severity)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_templates TO authenticated;
GRANT ALL ON public.notification_templates TO service_role;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "therapist manages own templates" ON public.notification_templates FOR ALL TO authenticated USING (therapist_id = auth.uid() AND public.has_role(auth.uid(), 'therapist')) WITH CHECK (therapist_id = auth.uid() AND public.has_role(auth.uid(), 'therapist'));
CREATE TRIGGER trg_notification_templates_updated BEFORE UPDATE ON public.notification_templates FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.secure_messages REPLICA IDENTITY FULL;
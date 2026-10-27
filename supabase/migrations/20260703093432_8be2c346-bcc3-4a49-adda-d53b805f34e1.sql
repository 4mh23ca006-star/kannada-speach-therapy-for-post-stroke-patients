DROP VIEW IF EXISTS public.therapist_directory;

CREATE TABLE IF NOT EXISTS public.therapist_directory (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  bio TEXT,
  hours TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.therapist_directory TO anon;
GRANT SELECT ON public.therapist_directory TO authenticated;
GRANT ALL ON public.therapist_directory TO service_role;

ALTER TABLE public.therapist_directory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view therapist directory" ON public.therapist_directory;
CREATE POLICY "Anyone can view therapist directory"
ON public.therapist_directory
FOR SELECT
TO anon, authenticated
USING (true);

INSERT INTO public.therapist_directory (id, name, role, bio, hours, updated_at)
SELECT id, name, role, bio, hours, now()
FROM public.therapist_profiles
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  bio = EXCLUDED.bio,
  hours = EXCLUDED.hours,
  updated_at = now();

CREATE OR REPLACE FUNCTION public.sync_therapist_directory()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.therapist_directory WHERE id = OLD.id;
    RETURN OLD;
  END IF;

  INSERT INTO public.therapist_directory (id, name, role, bio, hours, updated_at)
  VALUES (NEW.id, NEW.name, NEW.role, NEW.bio, NEW.hours, now())
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    bio = EXCLUDED.bio,
    hours = EXCLUDED.hours,
    updated_at = now();

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_therapist_directory() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_therapist_directory() FROM anon;
REVOKE ALL ON FUNCTION public.sync_therapist_directory() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.sync_therapist_directory() TO service_role;

DROP TRIGGER IF EXISTS trg_sync_therapist_directory ON public.therapist_profiles;
CREATE TRIGGER trg_sync_therapist_directory
AFTER INSERT OR UPDATE OR DELETE ON public.therapist_profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_therapist_directory();
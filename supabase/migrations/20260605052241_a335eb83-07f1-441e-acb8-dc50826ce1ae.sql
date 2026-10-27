
-- 1) Therapist profiles: drop overly permissive SELECT and add narrow policies
DROP POLICY IF EXISTS "Anyone authenticated can view therapists" ON public.therapist_profiles;

-- Patients can SELECT only their assigned therapist's full row (for contact info)
CREATE POLICY "Patients view assigned therapist"
ON public.therapist_profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT assigned_therapist_id FROM public.patients
    WHERE id = auth.uid() AND assigned_therapist_id IS NOT NULL
  )
);

-- Public directory view exposing only non-sensitive fields (no email/phone)
CREATE OR REPLACE VIEW public.therapist_directory
WITH (security_invoker = true) AS
SELECT id, name, role, bio, hours
FROM public.therapist_profiles;

GRANT SELECT ON public.therapist_directory TO authenticated;

-- 2) Revoke EXECUTE on has_role from anon (still needed by authenticated for RLS)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;

-- 3) Realtime authorization: require auth to subscribe; block anon broadcast access.
-- RLS on base tables still filters postgres_changes payloads per user.
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can receive realtime" ON realtime.messages;
CREATE POLICY "Authenticated can receive realtime"
ON realtime.messages
FOR SELECT
TO authenticated
USING (true);

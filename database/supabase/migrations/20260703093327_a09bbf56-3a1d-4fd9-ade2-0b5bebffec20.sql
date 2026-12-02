ALTER VIEW public.therapist_directory SET (security_invoker = false);

GRANT SELECT ON public.therapist_directory TO authenticated;
GRANT SELECT ON public.therapist_directory TO anon;
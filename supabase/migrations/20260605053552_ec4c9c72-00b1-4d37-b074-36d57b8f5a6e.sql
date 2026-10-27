DROP POLICY IF EXISTS "Therapists mark patient messages read" ON public.secure_messages;
CREATE POLICY "Therapists mark patient messages read"
ON public.secure_messages
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'therapist') AND sender_role = 'patient')
WITH CHECK (public.has_role(auth.uid(), 'therapist') AND sender_role = 'patient');
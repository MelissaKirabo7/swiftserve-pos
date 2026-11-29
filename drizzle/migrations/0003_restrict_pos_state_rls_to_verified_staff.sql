CREATE OR REPLACE FUNCTION public.is_staff_member(_auth_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.app_users
    WHERE auth_user_id = _auth_user_id
      AND role IN ('superadmin', 'owner', 'rep')
  )
$$;

REVOKE ALL ON FUNCTION public.is_staff_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_staff_member(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Signed-in staff can read shop state" ON public.pos_state;
DROP POLICY IF EXISTS "Signed-in staff can update shop state" ON public.pos_state;
DROP POLICY IF EXISTS "Signed-in staff can create shop state" ON public.pos_state;

CREATE POLICY "Verified staff can read main shop state"
  ON public.pos_state
  FOR SELECT
  TO authenticated
  USING (id = 'main' AND public.is_staff_member(auth.uid()));

CREATE POLICY "Verified staff can update main shop state"
  ON public.pos_state
  FOR UPDATE
  TO authenticated
  USING (id = 'main' AND public.is_staff_member(auth.uid()))
  WITH CHECK (id = 'main' AND public.is_staff_member(auth.uid()));

CREATE POLICY "Managers can create main shop state"
  ON public.pos_state
  FOR INSERT
  TO authenticated
  WITH CHECK (id = 'main' AND public.is_staff_manager(auth.uid()));
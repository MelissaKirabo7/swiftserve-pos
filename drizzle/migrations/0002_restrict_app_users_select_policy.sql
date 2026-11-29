CREATE OR REPLACE FUNCTION public.is_staff_manager(_auth_user_id uuid)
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
      AND role IN ('superadmin', 'owner')
  )
$$;

REVOKE ALL ON FUNCTION public.is_staff_manager(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_staff_manager(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Signed-in staff can read staff list" ON public.app_users;

CREATE POLICY "Staff can read own account and managers can read all"
  ON public.app_users
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = auth_user_id
    OR public.is_staff_manager(auth.uid())
  );
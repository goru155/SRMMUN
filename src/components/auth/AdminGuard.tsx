import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { supabase } from '@/services/supabase';

type GuardState = 'checking' | 'signed-out' | 'not-staff' | 'allowed';

/** Blocks the staff console until Supabase confirms both a login and a staff profile. */
export function AdminGuard() {
  const [state, setState] = useState<GuardState>('checking');

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setState('signed-out');
      return;
    }

    let active = true;
    const checkStaffSession = async () => {
      // A valid login alone is not enough: staff access also needs a profiles row.
      const { data: { session }, error: sessionError } = await client.auth.getSession();
      if (!active) return;
      if (sessionError || !session) {
        setState('signed-out');
        return;
      }

      const { data: profile, error } = await client
        .from('profiles')
        .select('id')
        .eq('id', session.user.id)
        .maybeSingle();
      if (!active) return;
      if (error || !profile) {
        await client.auth.signOut();
        if (active) setState('not-staff');
        return;
      }
      setState('allowed');
    };

    void checkStaffSession();
    // Redirect immediately if the session is signed out in this tab or another tab.
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setState('signed-out');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (state === 'checking') {
    // Avoid briefly rendering protected pages while Supabase checks the saved session.
    return <div className="p-section text-center font-body text-body-md">Checking staff access…</div>;
  }
  if (state === 'signed-out') return <Navigate to="/admin/login" replace />;
  if (state === 'not-staff') return <Navigate to="/admin/login?error=staff-access" replace />;
  return <Outlet />;
}

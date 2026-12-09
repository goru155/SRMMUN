import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.0';
import { json, preflight } from '../_shared/http.ts';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// Gives the public form only the safe settings needed to render input choices.
// The underlying registration_config table stays unavailable to browser clients.
Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== 'GET' && req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const { data, error } = await db.from('registration_config')
    .select('srm_registration_regex,srm_institutions,non_srm_institution_mode,non_srm_institutions')
    .eq('id', true).single();
  if (error) {
    console.error('get-registration-config failed', error);
    return json({ error: 'Registration settings are unavailable.' }, 500);
  }
  return json({ config: data });
});

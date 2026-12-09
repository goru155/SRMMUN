// Central place for browser-safe Vite settings. Only public keys belong here.
export const publicEnv = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? '',
  // Prefer the newer publishable key name; keep the anon variable for older local setups.
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
  razorpayKeyId: import.meta.env.VITE_RAZORPAY_KEY_ID ?? '',
  appName: import.meta.env.VITE_APP_NAME || 'SRMMUN',
} as const;

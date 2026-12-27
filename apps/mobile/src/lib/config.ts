/** Everything here is public: it ships inside the app. Secrets live in Supabase. See .env.example. */
export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  /** Address people open links at. Invites use it, so they work on any device. */
  appUrl: (process.env.EXPO_PUBLIC_APP_URL ?? '').replace(/\/$/, ''),
  mapStyleLight: process.env.EXPO_PUBLIC_MAP_STYLE_LIGHT || 'https://tiles.openfreemap.org/styles/bright',
  mapStyleDark: process.env.EXPO_PUBLIC_MAP_STYLE_DARK || 'https://tiles.openfreemap.org/styles/dark',
  googleSignIn: process.env.EXPO_PUBLIC_GOOGLE_SIGN_IN === '1',
  demoUrl: 'https://roamr-app-demo.vercel.app/onboarding',
  privacyUrl: 'https://roam-r.vercel.app/privacy',
};
export const configured = !!(config.supabaseUrl && config.supabaseKey);

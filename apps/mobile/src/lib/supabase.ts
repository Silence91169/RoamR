import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { config, configured } from './config';
import { sessionStorage } from './storage';

export const supabase = createClient(configured ? config.supabaseUrl : 'http://not-configured.invalid', config.supabaseKey || 'none', {
  auth: { storage: sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: Platform.OS === 'web', flowType: 'pkce' },
});

// Phones pause timers in the background, so token refresh follows the app's state.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
}

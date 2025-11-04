import { supabase } from './supabase';

export async function ensureAnonSession() {
  if (!supabase || !import.meta.env.VITE_SUPABASE_URL) {
    return null;
  }
  
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) return session;

    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      if (error.message?.includes('Anonymous sign-ins are disabled')) {
        console.warn('Anonymous sign-ins disabled, continuing without auth');
        return null;
      }
      throw error;
    }
    return data.session;
  } catch (error) {
    console.warn('Failed to create anonymous session, continuing without auth:', error);
    return null;
  }
}

export async function getCurrentUser() {
  if (!supabase || !import.meta.env.VITE_SUPABASE_URL) {
    return null;
  }
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch (error) {
    console.warn('Failed to get current user:', error);
    return null;
  }
}
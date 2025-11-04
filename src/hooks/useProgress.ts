import { supabase } from '../lib/supabase';
import { getCurrentUser } from '../lib/auth';

export async function saveSceneProgress({ sceneId, stars }: { sceneId: string; stars: number }) {
  const user = await getCurrentUser();
  
  // If no user, save to localStorage as fallback
  if (!user) {
    try {
      const progress = JSON.parse(localStorage.getItem('scene_progress') || '{}');
      progress[sceneId] = { stars, last_seen_at: new Date().toISOString() };
      localStorage.setItem('scene_progress', JSON.stringify(progress));
      return;
    } catch (error) {
      console.warn('Failed to save progress to localStorage:', error);
      return;
    }
  }

  // Try to save to Supabase, fallback to localStorage if it fails
  try {
    await supabase
      .from('user_progress')
      .upsert({
        user_id: user.id,
        scene_id: sceneId,
        stars,
        last_seen_at: new Date().toISOString()
      }, { onConflict: 'user_id,scene_id' });
  } catch (error) {
    console.warn('Failed to save progress to Supabase:', error);
    // Fallback to localStorage
    try {
      const progress = JSON.parse(localStorage.getItem('scene_progress') || '{}');
      progress[sceneId] = { stars, last_seen_at: new Date().toISOString() };
      localStorage.setItem('scene_progress', JSON.stringify(progress));
    } catch (e) {
      console.warn('Failed to save progress to localStorage:', e);
    }
  }
}

export async function getUserProgress(userId: string) {
  const { data, error } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId);

  if (error) throw error;
  return data || [];
}
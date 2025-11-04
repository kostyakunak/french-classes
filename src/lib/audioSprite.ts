import { Howl } from 'howler';

export function createSprite(src: string, cues: Record<string, [number, number]>) {
  if (!cues || typeof cues !== 'object') {
    console.warn('Invalid cues provided to createSprite:', cues);
    return null;
  }
  
  if (!src) {
    console.warn('No audio source provided to createSprite');
    return null;
  }

  try {
    const howl = new Howl({ src: [src], html5: true });
    return {
      play(name: string) {
        if (!cues || !name) {
          console.warn('Invalid cue name or cues object');
          howl.play(); // Fallback: just play the audio
          return;
        }
        
        if (!cues[name]) {
          console.warn(`Cue "${name}" not found in sprite. Available cues:`, Object.keys(cues));
          howl.play(); // Fallback: just play the audio
          return;
        }
        
        const cueTimes = cues[name];
        if (!Array.isArray(cueTimes) || cueTimes.length !== 2) {
          console.warn(`Invalid cue format for "${name}":`, cueTimes);
          howl.play();
          return;
        }
        
        const [start, end] = cueTimes;
        if (typeof start !== 'number' || typeof end !== 'number') {
          console.warn(`Invalid cue times for "${name}":`, { start, end });
          howl.play();
          return;
        }
        
        const soundId = howl.play();
        howl.seek(start, soundId);
        setTimeout(() => howl.stop(soundId), (end - start) * 1000);
      }
    };
  } catch (error) {
    console.error('Failed to create audio sprite:', error);
    return null;
  }
}
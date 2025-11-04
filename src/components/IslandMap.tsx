import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { supabase, type World } from '../lib/supabase';
import { getCurrentUser } from '../lib/auth';

export function IslandMap() {
  const [worlds, setWorlds] = useState<World[]>([]);
  const [hoveredIsland, setHoveredIsland] = useState<string | null>(null);
  const [completedSeeds, setCompletedSeeds] = useState(0);
  const [totalSeeds, setTotalSeeds] = useState(0);

  useEffect(() => {
    loadWorlds();
    loadProgress();
  }, []);

  async function loadWorlds() {
    try {
      const { data } = await supabase
        .from('worlds')
        .select('*')
        .order('order');

      if (data && data.length > 0) {
        setWorlds(data);
      } else {
        // Fallback to manifest
        try {
          const res = await fetch('/content-manifest.json');
          const manifest = await res.json();
          if (manifest.worlds) {
            setWorlds(manifest.worlds);
          }
        } catch (e) {
          console.warn('Failed to load worlds from manifest:', e);
        }
      }
    } catch (error) {
      console.warn('Failed to load worlds from Supabase, trying manifest:', error);
      try {
        const res = await fetch('/content-manifest.json');
        const manifest = await res.json();
        if (manifest.worlds) {
          setWorlds(manifest.worlds);
        }
      } catch (e) {
        console.warn('Failed to load worlds from manifest:', e);
      }
    }
  }

  async function loadProgress() {
    try {
      // Try to load from content-manifest.json first
      const res = await fetch('/content-manifest.json');
      const manifest = await res.json();
      const totalScenes = manifest.scenes?.length || 0;
      setTotalSeeds(totalScenes);

      // Try to load completed scenes from Supabase
      const user = await getCurrentUser();
      if (user && supabase) {
        try {
          const { data: progress } = await supabase
            .from('user_progress')
            .select('scene_id')
            .eq('user_id', user.id);

          if (progress) {
            setCompletedSeeds(progress.length);
            return;
          }
        } catch (e) {
          console.warn('Failed to load progress from Supabase:', e);
        }
      }

      // Fallback to localStorage
      try {
        const stored = localStorage.getItem('scene_progress');
        if (stored) {
          const progress = JSON.parse(stored);
          const completed = Object.keys(progress).filter(
            (sceneId) => progress[sceneId]?.stars > 0
          ).length;
          setCompletedSeeds(completed);
        }
      } catch (e) {
        console.warn('Failed to load progress from localStorage:', e);
      }
    } catch (error) {
      console.warn('Failed to load progress:', error);
    }
  }

  const handleIslandClick = (worldSlug: string) => {
    window.location.hash = `#world/${worldSlug}`;
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-8">
      <div className="text-center space-y-12">
        <div className="space-y-4 animate-fadeIn">
          <h1 className="text-5xl font-light text-gray-800" style={{ fontFamily: 'Poppins, sans-serif' }}>
            Souffle
          </h1>
          <p className="text-xl text-gray-600 font-light">
            Путешествие во французский через образы и эмоции
          </p>
        </div>

        <div className="flex flex-col items-center gap-8 mt-16">
          {worlds.map((world, index) => {
            // Default color palette if not provided
            const palette = (world as any).color_palette || {
              primary: '#4A90E2',
              secondary: '#7B68EE',
              accent: '#50C878'
            };
            const titleFr = (world as any).title_fr || world.title || world.slug;
            const titleRu = (world as any).title_ru || world.title || '';
            
            return (
            <button
              key={world.id}
              onClick={() => handleIslandClick(world.slug)}
              onMouseEnter={() => setHoveredIsland(world.id)}
              onMouseLeave={() => setHoveredIsland(null)}
              className="relative group"
              style={{
                animation: `floatIn 1s ease-out ${index * 0.2}s both`
              }}
            >
              <div
                className="relative w-80 h-80 rounded-full transition-all duration-700 ease-out"
                style={{
                  background: `radial-gradient(circle at 30% 30%, ${palette.primary}40, ${palette.secondary}30, ${palette.accent}20)`,
                  transform: hoveredIsland === world.id ? 'scale(1.05) translateY(-8px)' : 'scale(1)',
                  boxShadow: hoveredIsland === world.id
                    ? `0 20px 60px ${palette.primary}30, inset 0 0 60px ${palette.secondary}20`
                    : `0 10px 40px ${palette.primary}20, inset 0 0 40px ${palette.secondary}15`,
                  filter: 'blur(1px)',
                }}
              >
                <div className="absolute inset-0 rounded-full overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-30"
                    style={{
                      background: `radial-gradient(circle at 70% 40%, ${palette.accent}60 0%, transparent 50%)`,
                      animation: 'breathe 4s ease-in-out infinite'
                    }}
                  />
                </div>
              </div>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
                <Sparkles
                  className="w-12 h-12 mb-4 transition-transform duration-500"
                  style={{
                    color: palette.primary,
                    transform: hoveredIsland === world.id ? 'rotate(20deg) scale(1.2)' : 'rotate(0deg) scale(1)',
                    filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.1))'
                  }}
                />
                <h2
                  className="text-3xl font-light mb-2"
                  style={{
                    color: '#243B55',
                    textShadow: '0 2px 4px rgba(255,255,255,0.5)'
                  }}
                >
                  {titleFr}
                </h2>
                {titleRu && (
                  <p className="text-sm font-light text-gray-700">
                    {titleRu}
                  </p>
                )}
              </div>

              <div
                className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              >
                Начать путешествие
              </div>
            </button>
            );
          })}

          <div className="mt-8 flex items-center gap-2 text-sm text-gray-500">
            <span className="inline-block w-3 h-3 rounded-full bg-green-400 animate-pulse" />
            <span>{completedSeeds}/{totalSeeds} уроков завершено</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes floatIn {
          from {
            opacity: 0;
            transform: translateY(40px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes breathe {
          0%, 100% {
            transform: scale(1) translate(0, 0);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.3) translate(-5%, -5%);
            opacity: 0.5;
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

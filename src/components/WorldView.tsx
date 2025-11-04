import { useEffect, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { supabase, type Scene as SceneType, type World } from '../lib/supabase';
import { SceneHost } from './SceneHost';
import { TAnyScene } from '../schemas/scene';
import { ProgressTree } from './ProgressTree';

interface WorldViewProps {
  worldSlug: string;
}

export function WorldView({ worldSlug }: WorldViewProps) {
  const [world, setWorld] = useState<World | null>(null);
  const [scenes, setScenes] = useState<SceneType[]>([]);
  const [currentScene, setCurrentScene] = useState<TAnyScene | null>(null);
  const [completedScenes, setCompletedScenes] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadWorldAndScenes();
  }, [worldSlug]);

  async function loadWorldAndScenes() {
    try {
      const { data: worldData } = await supabase
        .from('worlds')
        .select('*')
        .eq('slug', worldSlug)
        .maybeSingle();

      if (worldData) {
        setWorld(worldData);

        const { data: scenesData } = await supabase
          .from('scenes')
          .select('*')
          .eq('world_id', worldData.id)
          .order('order');

        if (scenesData) {
          setScenes(scenesData);
        }
        return;
      }
    } catch (error) {
      console.warn('Failed to load from Supabase, trying manifest:', error);
    }

    // Fallback to manifest
    try {
      const res = await fetch('/content-manifest.json');
      const manifest = await res.json();
      
      // Find world in manifest
      const worldData = manifest.worlds?.find((w: any) => w.slug === worldSlug);
      if (worldData) {
        // Convert manifest world format to World type
        const convertedWorld: World = {
          id: worldData.id,
          slug: worldData.slug,
          title_fr: worldData.title_fr || worldData.title,
          title_ru: worldData.title_ru || '',
          description: worldData.description || '',
          color_palette: worldData.color_palette || {
            primary: '#4A90E2',
            secondary: '#7B68EE',
            accent: '#50C878'
          },
          order: worldData.order || 1
        };
        setWorld(convertedWorld);

        // Load lessons and scenes for this world
        const worldLessons = manifest.lessons?.filter((l: any) => l.worldId === worldData.id) || [];
        const worldScenes = manifest.scenes?.filter((s: any) => 
          worldLessons.some((l: any) => l.id === s.lessonId)
        ) || [];

        // Convert scenes from manifest format - use scene data if available
        const convertedScenes: SceneType[] = worldScenes
          .sort((a: any, b: any) => a.order - b.order)
          .map((sceneMeta: any) => {
            // Store full scene data in content_spec for later use
            return {
              id: sceneMeta.id,
              slug: `${sceneMeta.lessonId}-${sceneMeta.order}`,
              type: sceneMeta.type,
              order: sceneMeta.order,
              title_fr: sceneMeta.data?.title || sceneMeta.id,
              is_core: false,
              world_id: worldData.id,
              content_spec: sceneMeta.data || {} // Store full scene data here
            } as SceneType;
          });

        setScenes(convertedScenes);
      }
    } catch (e) {
      console.error('Failed to load from manifest:', e);
    }
  }

  const handleSceneClick = async (scene: SceneType) => {
    // First priority: use scene data from content_spec (loaded from manifest)
    if (scene.content_spec && Object.keys(scene.content_spec).length > 0 && (scene.content_spec as any).id) {
      setCurrentScene(scene.content_spec as TAnyScene);
      return;
    }
    
    // Second priority: try to load from manifest directly
    try {
      const res = await fetch('/content-manifest.json');
      const manifest = await res.json();
      const sceneMeta = manifest.scenes?.find((s: any) => s.id === scene.id);
      if (sceneMeta?.data) {
        setCurrentScene(sceneMeta.data as TAnyScene);
        return;
      }
    } catch (e) {
      console.warn('Failed to load from manifest:', e);
    }

    // Third priority: try to load scene from file
    try {
      const res = await fetch('/content-manifest.json');
      const manifest = await res.json();
      
      // Find lesson that contains this scene
      const lesson = manifest.lessons?.find((l: any) => {
        const sceneInManifest = manifest.scenes?.find((s: any) => s.id === scene.id);
        return sceneInManifest?.lessonId === l.id;
      });
      
      if (lesson) {
        // Try format: scene-001-immersion.json
        const scenePath1 = `/content/lessons/${lesson.slug}/scenes/scene-${scene.order.toString().padStart(3, '0')}-${scene.type.replace(/_/g, '-')}.json`;
        let sceneRes = await fetch(scenePath1);
        if (sceneRes.ok) {
          const sceneData = await sceneRes.json();
          setCurrentScene(sceneData as TAnyScene);
          return;
        }
        
        // Try format: scene-001.json
        const scenePath2 = `/content/lessons/${lesson.slug}/scenes/scene-${scene.order.toString().padStart(3, '0')}.json`;
        sceneRes = await fetch(scenePath2);
        if (sceneRes.ok) {
          const sceneData = await sceneRes.json();
          setCurrentScene(sceneData as TAnyScene);
          return;
        }
        
        // Try format: {scene.id}.json
        const scenePath3 = `/content/lessons/${lesson.slug}/scenes/${scene.id}.json`;
        sceneRes = await fetch(scenePath3);
        if (sceneRes.ok) {
          const sceneData = await sceneRes.json();
          setCurrentScene(sceneData as TAnyScene);
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to load scene file:', e);
    }
    
    // Fallback: convert SceneType to TAnyScene with minimal data
    setCurrentScene({
      id: scene.id,
      type: (scene.type.includes('_') ? scene.type.replace(/_/g, '-') : scene.type) as any,
      order: scene.order,
      lessonId: scene.slug.split('-')[0],
      title: scene.title_fr || scene.id,
      media: {} // Empty media to prevent errors
    } as TAnyScene);
  };

  const handleSceneComplete = () => {
    if (currentScene) {
      setCompletedScenes(prev => new Set([...prev, currentScene.id]));
      setCurrentScene(null);
    }
  };

  const handleBack = () => {
    if (currentScene) {
      setCurrentScene(null);
    } else {
      window.location.hash = '';
    }
  };

  if (currentScene) {
    return (
      <SceneHost
        scene={currentScene}
        onComplete={handleSceneComplete}
        onBack={handleBack}
      />
    );
  }

  if (!world) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full p-8">
      <button
        onClick={handleBack}
        className="flex items-center gap-2 px-4 py-2 rounded-full text-gray-700 hover:bg-white/50 transition-all duration-300 mb-8"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="font-light">Carte du monde</span>
      </button>

      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16 space-y-8">
          <div className="space-y-4">
            <h1 className="text-5xl font-light text-gray-800">
              {world.title_fr || world.title || world.slug}
            </h1>
            {world.description && (
              <p className="text-xl text-gray-600 font-light">
                {world.description}
              </p>
            )}
          </div>

          <ProgressTree completedSeeds={completedScenes.size} totalSeeds={scenes.length} />

          <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
            <span className="inline-block w-3 h-3 rounded-full bg-green-400 animate-pulse" />
            <span>{completedScenes.size}/{scenes.length} уроков завершено</span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute left-1/2 top-0 bottom-0 w-1 -translate-x-1/2 opacity-20"
            style={{
              background: `linear-gradient(to bottom, ${(world as any).color_palette?.primary || '#4A90E2'}, ${(world as any).color_palette?.secondary || '#7B68EE'})`,
              filter: 'blur(2px)'
            }}
          />

          <div className="space-y-8">
            {scenes.map((scene, index) => {
              const isCompleted = completedScenes.has(scene.id);
              const isLocked = index > 0 && !completedScenes.has(scenes[index - 1].id);

              return (
                <div
                  key={scene.id}
                  className="relative"
                  style={{
                    animation: `floatIn 0.6s ease-out ${index * 0.1}s both`
                  }}
                >
                  <button
                    onClick={() => !isLocked && handleSceneClick(scene)}
                    disabled={isLocked}
                    className={`w-full p-6 rounded-3xl transition-all duration-500 ${
                      isLocked ? 'opacity-50 cursor-not-allowed' : 'hover:scale-102 hover:-translate-y-1'
                    }`}
                    style={{
                      background: isCompleted
                        ? `linear-gradient(135deg, ${(world as any).color_palette?.accent || '#50C878'}40, ${(world as any).color_palette?.primary || '#4A90E2'}30)`
                        : 'rgba(255, 255, 255, 0.5)',
                      backdropFilter: 'blur(10px)',
                      border: '2px solid rgba(255, 255, 255, 0.4)',
                      boxShadow: isCompleted
                        ? `0 8px 24px ${(world as any).color_palette?.accent || '#50C878'}30`
                        : '0 4px 12px rgba(0, 0, 0, 0.05)'
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-light"
                          style={{
                            background: isCompleted
                              ? `linear-gradient(135deg, ${(world as any).color_palette?.primary || '#4A90E2'}, ${(world as any).color_palette?.secondary || '#7B68EE'})`
                              : 'rgba(255, 255, 255, 0.7)',
                            color: isCompleted ? 'white' : '#243B55'
                          }}
                        >
                          {isLocked ? <Lock className="w-5 h-5" /> : scene.order}
                        </div>
                        <div className="text-left">
                          <h3 className="text-xl font-light text-gray-800">
                            {scene.title_fr}
                          </h3>
                          <p className="text-sm text-gray-600 capitalize">
                            {scene.type.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </div>

                      {isCompleted && (
                        <div className="text-2xl">🌱</div>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes floatIn {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}

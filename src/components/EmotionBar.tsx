import { useState } from 'react';
import { track } from '../lib/analytics';

interface EmotionBarProps {
  emotionTags: string[];
  sceneId: string;
  onSelect?: (tag: string) => void;
  selectedTag?: string | null;
}

/**
 * Плашка с тегами эмоций внизу сцены
 * Позволяет пользователю выбрать, как он ощущает сцену
 * Сохраняет выбор для построения личной нейросети ассоциаций
 */
export function EmotionBar({ 
  emotionTags, 
  sceneId, 
  onSelect,
  selectedTag: controlledSelectedTag 
}: EmotionBarProps) {
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  
  // Используем controlled или uncontrolled режим
  const selectedTag = controlledSelectedTag !== undefined ? controlledSelectedTag : internalSelected;

  const handleSelect = (tag: string) => {
    if (controlledSelectedTag === undefined) {
      setInternalSelected(tag);
    }
    
    track('emotion_tag_selected', { 
      sceneId, 
      tag,
      timestamp: new Date().toISOString()
    });

    // Сохраняем в localStorage для персональных ассоциаций
    try {
      const userEmotions = JSON.parse(localStorage.getItem('user_emotions') || '{}');
      if (!userEmotions[sceneId]) {
        userEmotions[sceneId] = [];
      }
      userEmotions[sceneId].push({
        tag,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem('user_emotions', JSON.stringify(userEmotions));
    } catch (error) {
      console.warn('Failed to save emotion tag:', error);
    }

    onSelect?.(tag);
  };

  if (!emotionTags || emotionTags.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 animate-fadeIn pointer-events-none">
      <div
        className="px-6 py-4 rounded-3xl backdrop-blur-xl shadow-xl pointer-events-auto"
        style={{
          background: 'rgba(255, 255, 255, 0.8)',
          border: '2px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.1)'
        }}
      >
        <p className="text-sm text-gray-600 mb-3 text-center font-light">
          Как это ощущается?
        </p>
        <div className="flex gap-3 flex-wrap justify-center">
          {emotionTags.map((tag) => {
            const isSelected = selectedTag === tag;
            return (
              <button
                key={tag}
                onClick={() => handleSelect(tag)}
                className={`px-5 py-2 rounded-full text-sm font-light transition-all duration-300 ${
                  isSelected 
                    ? 'scale-105 shadow-lg' 
                    : 'hover:scale-102 hover:shadow-md'
                }`}
                style={{
                  background: isSelected
                    ? 'linear-gradient(135deg, #F9E79F 0%, #F5B6B4 100%)'
                    : 'rgba(255, 255, 255, 0.7)',
                  border: isSelected
                    ? '2px solid rgba(249, 231, 159, 0.8)'
                    : '2px solid rgba(255, 255, 255, 0.4)',
                  color: isSelected ? '#243B55' : '#4A5568',
                  boxShadow: isSelected
                    ? '0 4px 12px rgba(249, 231, 159, 0.4)'
                    : '0 2px 6px rgba(0, 0, 0, 0.05)'
                }}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out;
        }
      `}</style>
    </div>
  );
}


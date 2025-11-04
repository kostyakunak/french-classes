import { useEffect, useState } from 'react';

interface GrammarArrowProps {
  who: string;
  verb: string;
  what?: string;
  arrow?: string;
  duration?: number; // время показа в миллисекундах
  isCorrect?: boolean | null; // true = зеленый, false = красный, null/undefined = нейтральный
  onComplete?: () => void;
}

/**
 * Компонент визуальной грамматики
 * Показывает структуру предложения: кто → глагол → что
 * Появляется на 1-2 секунды после правильного ответа
 */
export function GrammarArrow({ 
  who, 
  verb, 
  what, 
  arrow = "→", 
  duration = 3000, // Увеличили по умолчанию до 3 секунд
  isCorrect = null, // null = нейтральная подсветка
  onComplete 
}: GrammarArrowProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Запускаем анимацию появления
    setIsAnimating(true);

    // Автоматически скрываем через duration
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => {
        onComplete?.();
      }, 300); // даем время на fade-out
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onComplete]);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 flex items-center justify-center z-50 pointer-events-none ${
        isAnimating ? 'animate-fadeIn' : ''
      }`}
      style={{
        animation: isVisible ? 'grammarSlideIn 0.5s ease-out' : 'grammarSlideOut 0.3s ease-in'
      }}
    >
      <div
        className="px-8 py-6 rounded-3xl backdrop-blur-xl shadow-2xl"
        style={isCorrect === true
          ? {
              // Зеленая подсветка для правильного ответа
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.95) 100%)',
              border: '3px solid #4CAF50',
              boxShadow: '0 8px 32px rgba(76, 175, 80, 0.4), 0 0 20px rgba(76, 175, 80, 0.3), inset 0 0 40px rgba(255, 255, 255, 0.5)'
            }
          : isCorrect === false
          ? {
              // Красная подсветка для неправильного ответа
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.95) 100%)',
              border: '3px solid #EF4444',
              boxShadow: '0 8px 32px rgba(239, 68, 68, 0.4), 0 0 20px rgba(239, 68, 68, 0.3), inset 0 0 40px rgba(255, 255, 255, 0.5)'
            }
          : {
              // Нейтральная подсветка (синяя/фиолетовая) для immersion сцен без проверки
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.95) 100%)',
              border: '3px solid rgba(139, 92, 246, 0.5)',
              boxShadow: '0 20px 60px rgba(139, 92, 246, 0.2), inset 0 0 40px rgba(255, 255, 255, 0.5)'
            }}
      >
        <div className="flex items-center gap-4 text-3xl font-light">
          {/* Кто */}
          <span
            className="px-6 py-3 rounded-2xl"
            style={{
              background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
              color: 'white',
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)'
            }}
          >
            {who}
          </span>

          {/* Стрелка */}
          <span
            className="text-4xl text-purple-600"
            style={{
              animation: 'arrowPulse 1s ease-in-out infinite'
            }}
          >
            {arrow}
          </span>

          {/* Глагол */}
          <span
            className="px-6 py-3 rounded-2xl"
            style={{
              background: 'linear-gradient(135deg, #EC4899 0%, #DB2777 100%)',
              color: 'white',
              boxShadow: '0 4px 12px rgba(236, 72, 153, 0.3)'
            }}
          >
            {verb}
          </span>

          {/* Что (если есть) */}
          {what && (
            <>
              <span
                className="text-4xl text-purple-600"
                style={{
                  animation: 'arrowPulse 1s ease-in-out infinite'
                }}
              >
                {arrow}
              </span>
              <span
                className="px-6 py-3 rounded-2xl"
                style={{
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  color: 'white',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                }}
              >
                {what}
              </span>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes grammarSlideIn {
          from {
            opacity: 0;
            transform: translateY(40px) scale(0.9);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes grammarSlideOut {
          from {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateY(-20px) scale(0.95);
          }
        }

        @keyframes arrowPulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.1);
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

        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}


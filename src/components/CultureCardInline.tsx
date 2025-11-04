import { X } from 'lucide-react';

interface CultureCardInlineProps {
  title: string;
  text: string;
  image?: string;
  onClose: () => void;
}

/**
 * Мини-карточка культуры, показываемая поверх сцены
 * Появляется после успешного ответа для закрепления культурного контекста
 */
export function CultureCardInline({ title, text, image, onClose }: CultureCardInlineProps) {
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative max-w-md w-full rounded-3xl shadow-2xl p-8 animate-slideUp"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.95) 100%)',
          border: '3px solid rgba(139, 92, 246, 0.3)',
          boxShadow: '0 20px 60px rgba(139, 92, 246, 0.2), inset 0 0 40px rgba(255, 255, 255, 0.5)'
        }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/50 hover:bg-white/70 transition-all duration-300"
        >
          <X className="w-5 h-5 text-gray-700" />
        </button>

        {image && (
          <div className="mb-6 rounded-2xl overflow-hidden">
            <img
              src={image}
              alt={title}
              className="w-full h-48 object-cover"
            />
          </div>
        )}

        <h3 className="text-2xl font-light text-gray-800 mb-4">
          {title}
        </h3>

        <p className="text-gray-700 font-light leading-relaxed mb-6">
          {text}
        </p>

        <button
          onClick={onClose}
          className="w-full py-3 px-6 rounded-full bg-gradient-to-r from-purple-200 to-pink-200 text-gray-800 font-light hover:shadow-lg transition-all duration-300"
        >
          Compris!
        </button>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(40px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .animate-slideUp {
          animation: slideUp 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}


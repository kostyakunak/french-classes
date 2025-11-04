import { useState, useEffect } from 'react';
import { ArrowLeft, Volume2, Lightbulb } from 'lucide-react';
import { TImmersionScene } from '../../schemas/scene';
import { usePrefetchNextScene } from '../../hooks/usePrefetchNextScene';
import { createSprite } from '../../lib/audioSprite';
import { track } from '../../lib/analytics';
import { saveSceneProgress } from '../../hooks/useProgress';
import { useSplash } from '../../hooks/useSplash';
import WatercolorSplash from '../WatercolorSplash';
import { GrammarArrow } from '../GrammarArrow';
import { EmotionBar } from '../EmotionBar';
import { CultureCardInline } from '../CultureCardInline';

interface SceneImmersionProps {
  scene: TImmersionScene;
  onComplete: () => void;
  onBack: () => void;
  nextAssets?: string[];
}

export function SceneImmersion({ scene, onComplete, onBack, nextAssets = [] }: SceneImmersionProps) {
  const [showHint, setShowHint] = useState(false);
  const [hintRequested, setHintRequested] = useState(false); // Пользователь нажал на лампочку
  const [userResponse, setUserResponse] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showGrammarArrow, setShowGrammarArrow] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [hasPlayedAudio, setHasPlayedAudio] = useState(false);
  const [selectedEmotionTag, setSelectedEmotionTag] = useState<string | null>(null);
  const [showNextButton, setShowNextButton] = useState(false); // Кнопка "Далее" для перехода
  const [showTransitionCulture, setShowTransitionCulture] = useState(false); // CultureCard перед переходом
  const { trigger: triggerSplash, currentSplash } = useSplash();

  // Prefetch next scene assets
  usePrefetchNextScene(nextAssets);

  // Analytics tracking
  useEffect(() => {
    track('scene_opened', { sceneId: scene.id, sceneType: scene.type });
    // Debug: log scene data to check if audioQuestion is present
    console.log('SceneImmersion - scene data:', {
      id: scene.id,
      type: scene.type,
      hasAudioQuestion: !!(scene as any).audioQuestion,
      audioQuestion: (scene as any).audioQuestion,
      hasCorrectAnswer: !!(scene as any).correctAnswer,
      correctAnswer: (scene as any).correctAnswer
    });
  }, [scene.id]);

  // Audio sprite for scene
  const audioSprite = (() => {
    if (!scene.media?.audioSprite || !scene.media?.cues) {
      return null;
    }
    try {
      // Convert cues array to object format: { "text": [start, end] }
      const cuesObj: Record<string, [number, number]> = {};
      if (Array.isArray(scene.media.cues)) {
        scene.media.cues.forEach((cue: any) => {
          if (cue && cue.text && Array.isArray(cue.t) && cue.t.length === 2) {
            cuesObj[cue.text] = [cue.t[0], cue.t[1]];
          }
        });
      }
      return Object.keys(cuesObj).length > 0 ? createSprite(scene.media.audioSprite, cuesObj) : null;
    } catch (error) {
      console.warn('Failed to create audio sprite from cues:', error);
      return null;
    }
  })();

  const playAudio = (text: string) => {
    if (audioSprite && audioSprite.play) {
      try {
        audioSprite.play(text);
        track('audio_play', { sceneId: scene.id, type: 'scene', cue: text });
      } catch (error) {
        console.warn('Failed to play audio sprite, using TTS:', error);
        // Fallback to TTS
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'fr-FR';
          utterance.rate = 0.9;
          window.speechSynthesis.speak(utterance);
        }
      }
    } else if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'fr-FR';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
      track('audio_play', { sceneId: scene.id, type: 'tts' });
    }
  };

  // Воспроизведение аудио-вопроса для задания на аудирование
  const playAudioQuestion = () => {
    if (scene.audioQuestion && audioSprite && audioSprite.play) {
      try {
        audioSprite.play(scene.audioQuestion);
        setHasPlayedAudio(true);
        track('audio_play', { sceneId: scene.id, type: 'question', text: scene.audioQuestion });
      } catch (error) {
        console.warn('Failed to play audio question:', error);
        // Fallback to TTS
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(scene.audioQuestion);
          utterance.lang = 'fr-FR';
          utterance.rate = 0.9;
          window.speechSynthesis.speak(utterance);
          setHasPlayedAudio(true);
          track('audio_play', { sceneId: scene.id, type: 'tts', text: scene.audioQuestion });
        }
      }
    }
  };

  const handleAnswer = async (emotion: string) => {
    setUserResponse(emotion);
    
    // Проверяем правильность ответа, если есть правильный ответ
    let correct: boolean | null = null;
    if (scene.correctAnswer) {
      correct = emotion === scene.correctAnswer;
      setIsCorrect(correct);
      
      // Trigger appropriate splash
      triggerSplash(correct ? 'success' : 'error');
      
      // Track answer
      track(correct ? 'answer_correct' : 'answer_wrong', { 
        sceneId: scene.id, 
        answer: emotion,
        correctAnswer: scene.correctAnswer
      });
    } else {
      // Если нет правильного ответа - это свободный выбор (как раньше)
      triggerSplash('success');
      track('answer_correct', { sceneId: scene.id, answer: emotion });
    }

    // Показываем визуальную грамматику, если есть (на 3 секунды)
    // Перевод и CultureCard показываются ПОСЛЕ GrammarArrow в onComplete
    if (scene.visualGrammar && scene.visualGrammar.length > 0) {
      setShowGrammarArrow(true);
    } else {
      // Если нет грамматики, показываем перевод, затем кнопку "Далее"
      if (scene.translation) {
        setShowTranslation(true);
        setTimeout(() => {
          setShowNextButton(true);
        }, 2000);
      } else {
        // Если нет перевода, сразу показываем кнопку "Далее"
        setTimeout(() => {
          setShowNextButton(true);
        }, 500);
      }
    }

    // Save progress (won't throw error, uses localStorage fallback)
    try {
      await saveSceneProgress({ 
        sceneId: scene.id, 
        stars: correct === true ? 3 : (correct === false ? 1 : 3)
      });
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };


    // Обработчик клика на "Далее" - показываем интересный факт перед переходом к следующему заданию
    const handleNextClick = () => {
      setShowNextButton(false);
      // Всегда показываем culture card перед переходом (если есть)
      if (scene.culture) {
        setShowTransitionCulture(true);
      } else {
        // Если нет culture, сразу переходим к следующей сцене
        if (onComplete) {
          onComplete();
        }
      }
    };

    // Обработчик закрытия CultureCard перед переходом - переходим к следующей сцене
    const handleTransitionCultureClose = () => {
      setShowTransitionCulture(false);
      track('culture_card_opened', { sceneId: scene.id, title: scene.culture?.title, type: 'transition' });
      // Переходим к следующей сцене
      setTimeout(() => {
        if (onComplete) {
          onComplete();
        }
      }, 300);
    };

  return (
    <div className="min-h-screen w-full flex flex-col p-8">
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-gray-700 hover:bg-white/50 transition-all duration-300"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-light">Retour</span>
        </button>

        <div className="flex gap-3">
          <button
            onClick={() => {
              playAudio(scene.title || 'Titre');
              track('audio_play', { sceneId: scene.id, type: 'title' });
            }}
            className="p-3 rounded-full bg-white/50 hover:bg-white/70 transition-all duration-300 backdrop-blur-sm"
          >
            <Volume2 className="w-5 h-5 text-gray-700" />
          </button>

          <button
            onClick={() => {
              if (showHint) {
                // Если подсказка уже показана, скрываем её
                setShowHint(false);
                setHintRequested(false);
              } else {
                // Если подсказка не показана, показываем кнопку "Показать подсказку"
                setHintRequested(true);
              }
            }}
            className="p-3 rounded-full bg-white/50 hover:bg-white/70 transition-all duration-300 backdrop-blur-sm"
          >
            <Lightbulb className={`w-5 h-5 ${showHint ? 'text-yellow-500' : 'text-gray-700'}`} />
          </button>
        </div>
      </div>

        <div className="flex-1 flex flex-col items-center justify-center">
          <h2 className="text-4xl font-light text-gray-800 mb-8 text-center">
            {scene.title}
          </h2>

          {/* Story - микросюжет */}
          {scene.story && (
            <div className="mb-8 max-w-2xl mx-auto px-6 py-4 rounded-2xl bg-white/40 backdrop-blur-sm border border-white/50">
              <p className="text-lg text-gray-700 font-light italic leading-relaxed text-center">
                {scene.story}
              </p>
            </div>
          )}

        {/* Кнопка "Показать подсказку" - появляется после клика на лампочку */}
        {hintRequested && !showHint && scene.hints && (
          <div className="mb-8 flex justify-center">
            <button
              onClick={() => setShowHint(true)}
              className="px-6 py-3 rounded-full bg-yellow-100 hover:bg-yellow-200 text-yellow-800 font-medium transition-all duration-300 shadow-md"
            >
              💡 Показать подсказку
            </button>
          </div>
        )}

        {/* Подсказка - показывается только после клика на "Показать подсказку" */}
        {showHint && scene.hints && (
          <div className="mb-8 p-6 rounded-3xl max-w-md mx-auto animate-fadeIn"
               style={{
                 background: 'rgba(255, 255, 255, 0.6)',
                 backdropFilter: 'blur(10px)',
                 border: '2px solid rgba(255, 255, 255, 0.4)'
               }}>
            {scene.hints.map((hint, i) => (
              <p key={i} className="text-gray-700 font-light text-center mb-2">
                {hint.icon} {hint.hint}
              </p>
            ))}
          </div>
        )}

          <div className="space-y-8">
          <div className="relative aspect-video w-full max-w-2xl mx-auto rounded-3xl overflow-hidden shadow-2xl">
            <div
              className="absolute inset-0 flex items-center justify-center text-white text-2xl font-light"
              style={{
                background: 'linear-gradient(135deg, #A7D8F0 0%, #F5B6B4 100%)',
                animation: 'breathe 4s ease-in-out infinite'
              }}
            >
              <div className="text-center space-y-4 p-8">
                <div className="text-6xl">🪞</div>
                {scene.audioQuestion ? (
                  <div className="space-y-4">
                    <p className="text-2xl font-medium">Écoute et choisis l'émotion</p>
                    <div className="flex items-center gap-3 justify-center">
                      {!hasPlayedAudio ? (
                        <button
                          onClick={playAudioQuestion}
                          className="px-8 py-4 rounded-full bg-white text-purple-600 hover:bg-purple-50 transition-all duration-300 shadow-lg text-xl font-medium border-2 border-purple-300 hover:scale-105"
                        >
                          🔊 Écouter
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={playAudioQuestion}
                            className="px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-300 backdrop-blur-sm text-sm font-light"
                          >
                            🔁 Réécouter
                          </button>
                          {!userResponse && (
                            <p className="text-xl opacity-80">Quelle émotion as-tu entendue?</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-3xl">Je suis...</p>
                )}
              </div>
            </div>
          </div>

          {/* Основные кнопки эмоций - показываются всегда, но отключены до проигрывания аудио */}
          <div className="flex flex-wrap justify-center gap-4 max-w-2xl mx-auto mt-8" role="group" aria-label="Select your current emotion">
            {['content', 'fatigué', 'triste', 'heureux'].map((emotion) => {
              const isSelected = userResponse === emotion;
              const isRightAnswer = scene.correctAnswer && emotion === scene.correctAnswer;
              
              // Определяем стиль для выбранной кнопки
              let buttonStyle: React.CSSProperties = {
                background: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
              };
              
              if (isSelected) {
                if (scene.correctAnswer) {
                  // Если есть проверка правильности
                  if (isCorrect === true) {
                    // Правильный ответ - зеленый
                    buttonStyle = {
                      background: 'linear-gradient(135deg, #C5E3C8 0%, #7FB069 100%)',
                      backdropFilter: 'blur(10px)',
                      border: '3px solid #4CAF50',
                      boxShadow: '0 8px 32px rgba(76, 175, 80, 0.4), 0 0 20px rgba(76, 175, 80, 0.3)',
                      animation: 'successPulse 0.6s ease-out'
                    };
                  } else if (isCorrect === false) {
                    // Неправильный ответ - красный
                    buttonStyle = {
                      background: 'linear-gradient(135deg, #F8D7DA 0%, #E89B98 100%)',
                      backdropFilter: 'blur(10px)',
                      border: '3px solid #EF4444',
                      boxShadow: '0 8px 32px rgba(239, 68, 68, 0.4), 0 0 20px rgba(239, 68, 68, 0.3)'
                    };
                  }
                } else {
                  // Нет проверки - нейтральный зеленый (как раньше)
                  buttonStyle = {
                    background: 'linear-gradient(135deg, #C5E3C8 0%, #7FB069 100%)',
                    backdropFilter: 'blur(10px)',
                    border: '3px solid #4CAF50',
                    boxShadow: '0 8px 32px rgba(76, 175, 80, 0.4), 0 0 20px rgba(76, 175, 80, 0.3)',
                    animation: 'successPulse 0.6s ease-out'
                  };
                }
              }
              
              // Показываем правильный ответ зеленым, если был неправильный выбор
              if (!isSelected && userResponse && isRightAnswer && isCorrect === false) {
                buttonStyle = {
                  background: 'linear-gradient(135deg, #C5E3C8 0%, #7FB069 100%)',
                  backdropFilter: 'blur(10px)',
                  border: '2px dashed #4CAF50',
                  boxShadow: '0 4px 12px rgba(76, 175, 80, 0.2)'
                };
              }
              
                const isDisabled = !!userResponse || (scene.audioQuestion && !hasPlayedAudio);
                
                return (
                  <button
                    key={emotion}
                    onClick={() => !userResponse && !isDisabled && handleAnswer(emotion)}
                    disabled={isDisabled}
                    className={`px-8 py-4 rounded-full text-lg font-light transition-all duration-300 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                      isDisabled 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'hover:scale-105 cursor-pointer'
                    }`}
                    style={buttonStyle}
                    aria-label={`Select emotion: ${emotion}`}
                    role="button"
                    tabIndex={isDisabled ? -1 : 0}
                    title={isDisabled && scene.audioQuestion && !hasPlayedAudio ? "Сначала нажмите 'Écouter'" : undefined}
                  >
                  {isSelected && isCorrect === true && <span className="mr-2">✓</span>}
                  {isSelected && isCorrect === false && <span className="mr-2">✗</span>}
                  {!isSelected && userResponse && isRightAnswer && isCorrect === false && <span className="mr-2">✓</span>}
                  {emotion}
                </button>
              );
            })}
          </div>
        </div>
      </div>

        {/* Watercolor Splash Overlay - скрываем когда показывается CultureCard */}
        {currentSplash && !showTransitionCulture && (
          <WatercolorSplash variant={currentSplash as 'success' | 'error' | 'transition'} />
        )}

        {/* Grammar Arrow - показывается после ответа на 3 секунды */}
        {showGrammarArrow && scene.visualGrammar && scene.visualGrammar[0] && (
          <GrammarArrow
            who={scene.visualGrammar[0].who}
            verb={scene.visualGrammar[0].verb}
            what={scene.visualGrammar[0].what}
            arrow={scene.visualGrammar[0].arrow}
            duration={3000}
            isCorrect={scene.correctAnswer ? isCorrect : null} // зеленая/красная если есть проверка, нейтральная если нет
            onComplete={() => {
              setShowGrammarArrow(false);
              track('grammar_arrow_shown', { sceneId: scene.id });
              // После скрытия грамматики показываем перевод, затем culture card
              if (scene.translation) {
                setShowTranslation(true);
              }
              // После грамматики показываем перевод, затем кнопку "Далее"
              if (scene.translation) {
                // Показываем кнопку "Далее" после перевода
                setTimeout(() => {
                  setShowNextButton(true);
                }, 2000);
              } else {
                // Если нет перевода, сразу показываем кнопку "Далее"
                setTimeout(() => {
                  setShowNextButton(true);
                }, 500);
              }
            }}
          />
        )}

        {/* Перевод - показывается после ответа, скрывается когда показывается CultureCard */}
        {showTranslation && !showTransitionCulture && scene.translation && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 animate-fadeIn">
            <div className="bg-blue-50/90 backdrop-blur-xl rounded-2xl px-6 py-4 shadow-xl border-2 border-blue-200 max-w-md">
              <p className="text-sm text-blue-800 mb-1 font-medium">Перевод:</p>
              <p className="text-lg text-blue-900 font-light">{scene.translation}</p>
            </div>
          </div>
        )}


        {/* Кнопка "Далее" - показывается после завершения задания, скрывается когда показывается CultureCard */}
        {showNextButton && !showTransitionCulture && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 animate-fadeIn">
            <button
              onClick={handleNextClick}
              className="px-8 py-4 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium text-lg shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
            >
              Далее →
            </button>
          </div>
        )}

        {/* Culture Card перед переходом к следующему заданию */}
        {showTransitionCulture && scene.culture && (
          <CultureCardInline
            title={scene.culture.title}
            text={scene.culture.text}
            image={scene.culture.image}
            onClose={handleTransitionCultureClose}
          />
        )}

        {/* Emotion Bar - показывается только в сценах БЕЗ проверки правильности (без correctAnswer) */}
        {userResponse && !showTransitionCulture && !showGrammarArrow && !showNextButton && scene.emotionTags && scene.emotionTags.length > 0 && !selectedEmotionTag && !scene.correctAnswer && (
          <EmotionBar
            emotionTags={scene.emotionTags}
            sceneId={scene.id}
            selectedTag={selectedEmotionTag}
            onSelect={(tag) => {
              setSelectedEmotionTag(tag);
              // После выбора тега эмоции показываем кнопку "Далее"
              setTimeout(() => {
                setShowNextButton(true);
              }, 500);
            }}
          />
        )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes breathe {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.02); opacity: 0.95; }
        }

        @keyframes fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes successPulse {
          0% { 
            transform: scale(0.9);
            opacity: 0;
            box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.7);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 0 0 15px rgba(76, 175, 80, 0);
          }
          100% { 
            transform: scale(1);
            opacity: 1;
            box-shadow: 0 8px 32px rgba(76, 175, 80, 0.4), 0 0 20px rgba(76, 175, 80, 0.3);
          }
        }

        .animate-fade {
          animation: fade 0.85s ease-in-out;
        }
      `}</style>
    </div>
  );
}
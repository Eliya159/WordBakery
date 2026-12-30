import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Home, Pause, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { bakeryAudio } from '../game/audio';
import {
  evaluateSpelling,
  generateSpellingTiles,
  shuffleArray,
  splitHebrewGraphemes,
  splitHebrewWord,
} from '../game/hebrew';
import { CUSTOMERS, DIFFICULTY_META, DUO_TOTAL_ROUNDS, isVoiceDifficulty } from '../game/rules';
import { bakerySpeech, getTaskNarrationText } from '../game/speech';
import type {
  Difficulty,
  LetterRecognitionTask,
  MeaningTask,
  MissingLetterTask,
  ReadingSettings,
  SpellingTask,
  SpellingTile,
  WordTask,
} from '../game/types';
import { CustomerArt } from './CustomerArt';

type PlayerId = 'p1' | 'p2';

interface PlayerPanelState {
  tiles: SpellingTile[];
  placedTileIds: string[];
  wrongChoice: string | null;
  feedback: string | null;
  shakeKey: number;
  lockedUntil: number;
}

interface DuoGameViewProps {
  difficulty: Difficulty;
  taskQueue: WordTask[];
  muted: boolean;
  readingSettings: ReadingSettings;
  onToggleMute: () => void;
  onPause: () => void;
  onGoHome: () => void;
  onFinishDuo: (p1Score: number, p2Score: number) => void;
  onRoundWon?: (task: WordTask) => void;
}

function makeFreshPanel(baseTiles: SpellingTile[]): PlayerPanelState {
  return {
    tiles: baseTiles.map((t) => ({ ...t, used: false })),
    placedTileIds: [],
    wrongChoice: null,
    feedback: null,
    shakeKey: 0,
    lockedUntil: 0,
  };
}

export function DuoGameView({
  difficulty,
  taskQueue,
  muted,
  readingSettings,
  onToggleMute,
  onPause,
  onGoHome,
  onFinishDuo,
  onRoundWon,
}: DuoGameViewProps) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [roundWinner, setRoundWinner] = useState<PlayerId | null>(null);

  const currentTask: WordTask = taskQueue[roundIndex % taskQueue.length];
  const currentCustomer = CUSTOMERS[roundIndex % CUSTOMERS.length];

  const [sharedOptions, setSharedOptions] = useState<string[]>([]);
  const [p1, setP1] = useState<PlayerPanelState>(() => makeFreshPanel([]));
  const [p2, setP2] = useState<PlayerPanelState>(() => makeFreshPanel([]));

  const advanceTimerRef = useRef<number | null>(null);
  const resetTimersRef = useRef<{ p1: number | null; p2: number | null }>({ p1: null, p2: null });

  const initRound = useCallback((task: WordTask) => {
    if (resetTimersRef.current.p1) {
      window.clearTimeout(resetTimersRef.current.p1);
      resetTimersRef.current.p1 = null;
    }
    if (resetTimersRef.current.p2) {
      window.clearTimeout(resetTimersRef.current.p2);
      resetTimersRef.current.p2 = null;
    }

    setRoundWinner(null);
    if (task.type === 'spelling') {
      const baseTiles = generateSpellingTiles(task.word, task.distractors, `${task.id}-duo`);
      setP1(makeFreshPanel(baseTiles));
      setP2(makeFreshPanel(baseTiles));
      setSharedOptions([]);
    } else {
      setSharedOptions(shuffleArray(task.options));
      setP1(makeFreshPanel([]));
      setP2(makeFreshPanel([]));
    }
  }, []);

  const isVoiceActive = isVoiceDifficulty(difficulty) && readingSettings.voiceEnabled;

  useEffect(() => {
    if (currentTask) {
      initRound(currentTask);
      if (isVoiceActive && readingSettings.autoReadOrders) {
        const t = window.setTimeout(() => {
          bakerySpeech.speak(
            getTaskNarrationText(currentTask, readingSettings.useNiqqudForTts),
            {
              rate: readingSettings.speechRate,
              preferredVoiceURI: readingSettings.preferredVoiceURI,
              useNiqqudForTts: readingSettings.useNiqqudForTts,
            },
          );
        }, 250);
        return () => window.clearTimeout(t);
      }
    }
  }, [
    currentTask,
    initRound,
    isVoiceActive,
    readingSettings.autoReadOrders,
    readingSettings.preferredVoiceURI,
    readingSettings.speechRate,
    readingSettings.useNiqqudForTts,
  ]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      if (resetTimersRef.current.p1) window.clearTimeout(resetTimersRef.current.p1);
      if (resetTimersRef.current.p2) window.clearTimeout(resetTimersRef.current.p2);
    };
  }, []);

  const declareRoundWinner = useCallback(
    (winner: PlayerId) => {
      if (roundWinner !== null) return;
      setRoundWinner(winner);
      const nextP1 = winner === 'p1' ? p1Score + 1 : p1Score;
      const nextP2 = winner === 'p2' ? p2Score + 1 : p2Score;
      setP1Score(nextP1);
      setP2Score(nextP2);

      bakeryAudio.playOvenDing();
      bakeryAudio.playComboChime(winner === 'p1' ? 3 : 5);
      onRoundWon?.(currentTask);

      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = window.setTimeout(() => {
        if (roundIndex + 1 >= DUO_TOTAL_ROUNDS) {
          onFinishDuo(nextP1, nextP2);
        } else {
          setRoundIndex((prev) => prev + 1);
        }
      }, 1500);
    },
    [currentTask, onFinishDuo, onRoundWon, p1Score, p2Score, roundIndex, roundWinner],
  );

  const handleSpellingTile = (player: PlayerId, tileId: string) => {
    if (roundWinner || currentTask.type !== 'spelling') return;
    const setter = player === 'p1' ? setP1 : setP2;
    const current = player === 'p1' ? p1 : p2;
    if (Date.now() < current.lockedUntil) return;

    const targetLen = splitHebrewWord(currentTask.word).length;
    if (current.placedTileIds.length >= targetLen) return;

    const tile = current.tiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;

    bakeryAudio.playDoughClick();
    const nextTiles = current.tiles.map((t) => (t.id === tileId ? { ...t, used: true } : t));
    const nextPlaced = [...current.placedTileIds, tileId];

    // Auto-check instantly when the player fills the final slot!
    if (nextPlaced.length === targetLen) {
      const chosenLetters = nextPlaced
        .map((id) => nextTiles.find((t) => t.id === id)?.letter ?? '')
        .filter(Boolean);
      const evaluation = evaluateSpelling(currentTask.word, chosenLetters);

      if (evaluation.ok) {
        setter({
          ...current,
          tiles: nextTiles,
          placedTileIds: nextPlaced,
          feedback: null,
        });
        declareRoundWinner(player);
      } else {
        bakeryAudio.playGentleError();
        setter({
          ...current,
          tiles: nextTiles,
          placedTileIds: nextPlaced,
          feedback:
            evaluation.reason === 'final_letter'
              ? evaluation.hint ?? 'שִׂימוּ לֵב לָאוֹת הַסּוֹפִית!'
              : 'כִּמְעַט! נַסּוּ שׁוּב',
          shakeKey: current.shakeKey + 1,
          lockedUntil: Date.now() + 650,
        });
        if (resetTimersRef.current[player]) {
          window.clearTimeout(resetTimersRef.current[player]!);
        }
        resetTimersRef.current[player] = window.setTimeout(() => {
          setter((prev) => ({
            ...prev,
            tiles: prev.tiles.map((t) => ({ ...t, used: false })),
            placedTileIds: [],
          }));
        }, 650);
      }
    } else {
      setter({
        ...current,
        tiles: nextTiles,
        placedTileIds: nextPlaced,
        feedback: null,
      });
    }
  };

  const handleRemoveSlot = (player: PlayerId, slotIdx: number) => {
    if (roundWinner) return;
    const setter = player === 'p1' ? setP1 : setP2;
    const current = player === 'p1' ? p1 : p2;
    if (Date.now() < current.lockedUntil) return;

    const tileId = current.placedTileIds[slotIdx];
    if (!tileId) return;
    bakeryAudio.playReturnTile();
    setter({
      ...current,
      placedTileIds: current.placedTileIds.filter((_, idx) => idx !== slotIdx),
      tiles: current.tiles.map((t) => (t.id === tileId ? { ...t, used: false } : t)),
      feedback: null,
    });
  };

  const handleClear = (player: PlayerId) => {
    if (roundWinner) return;
    const setter = player === 'p1' ? setP1 : setP2;
    const current = player === 'p1' ? p1 : p2;
    if (Date.now() < current.lockedUntil || current.placedTileIds.length === 0) return;
    bakeryAudio.playReturnTile();
    setter({
      ...current,
      placedTileIds: [],
      tiles: current.tiles.map((t) => ({ ...t, used: false })),
      feedback: null,
    });
  };

  const handlePickChoice = (player: PlayerId, choice: string) => {
    if (roundWinner || currentTask.type === 'spelling') return;
    const setter = player === 'p1' ? setP1 : setP2;
    const current = player === 'p1' ? p1 : p2;
    if (Date.now() < current.lockedUntil) return;

    if (choice === currentTask.answer) {
      declareRoundWinner(player);
    } else {
      bakeryAudio.playGentleError();
      setter({
        ...current,
        wrongChoice: choice,
        feedback: 'כִּמְעַט! נַסּוּ עוֹד עוּגִיָּה',
        shakeKey: current.shakeKey + 1,
        lockedUntil: Date.now() + 650,
      });
    }
  };

  const renderPlayerStation = (player: PlayerId) => {
    const isP1 = player === 'p1';
    const state = isP1 ? p1 : p2;
    const won = roundWinner === player;
    const lost = roundWinner !== null && !won;
    const accent = isP1 ? '#0288D1' : '#D81B60';
    const accentDark = isP1 ? '#01579B' : '#9C1245';
    const tint = isP1 ? '#EEF8FF' : '#FFF1F6';
    const score = isP1 ? p1Score : p2Score;
    const label = isP1 ? 'שחקן 1' : 'שחקן 2';

    return (
      <section
        key={`${player}-${currentTask.id}-${state.shakeKey}`}
        aria-label={`תחנת אפייה ${label}`}
        className={`relative rounded-3xl border-4 p-4 sm:p-5 flex flex-col justify-between gap-3 transition-opacity duration-200 ${
          state.shakeKey > 0 && state.feedback ? 'anim-shake' : ''
        }`}
        style={{
          background: won ? 'var(--mint-soft)' : tint,
          borderColor: won ? 'var(--mint)' : accent,
          opacity: lost ? 0.58 : 1,
        }}
      >
        {/* Station header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded-xl font-black text-white text-sm font-display"
              style={{ background: accent }}
            >
              {isP1 ? '1' : '2'}
            </span>
            <h2 className="text-lg sm:text-xl font-black font-display" style={{ color: accentDark }}>
              {label}
            </h2>
          </div>

          <div
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 font-black text-base tabular-nums"
            style={{ background: '#FFFFFF', borderColor: accent, color: accentDark }}
          >
            <Trophy className="w-4 h-4" />
            <span>{score}</span>
          </div>
        </div>

        {/* Won Banner */}
        {won && (
          <div
            className="py-2 px-3 rounded-2xl border-2 text-center font-black font-display text-lg anim-bake-pop flex items-center justify-center gap-1.5"
            style={{ background: '#FFFFFF', borderColor: 'var(--mint)', color: '#1B5E20' }}
          >
            <Sparkles className="w-5 h-5" />
            <span>{label} ניצח בסיבוב! 🎉</span>
          </div>
        )}

        {/* Spelling task inside player's half */}
        {currentTask.type === 'spelling' && (() => {
          const spTask = currentTask as SpellingTask;
          const targetSlots = splitHebrewGraphemes(spTask.word);
          const placedTiles = state.placedTileIds
            .map((id) => state.tiles.find((t) => t.id === id))
            .filter((t): t is SpellingTile => Boolean(t));

          return (
            <div className="flex flex-col items-center gap-3 flex-1 justify-center">
              {/* Slots */}
              <div
                className="flex items-center justify-center flex-wrap gap-2 w-full rounded-2xl border-2 p-3"
                style={{ background: 'rgba(255,255,255,0.75)', borderColor: 'rgba(0,0,0,0.08)' }}
                dir="rtl"
              >
                {targetSlots.map((_, idx) => {
                  const placed = placedTiles[idx];
                  return (
                    <button
                      key={`${player}-slot-${idx}`}
                      type="button"
                      disabled={!placed || Boolean(roundWinner)}
                      onClick={() => placed && handleRemoveSlot(player, idx)}
                      aria-label={placed ? `${label} הסרת ${placed.letter}` : `${label} משבצת ${idx + 1}`}
                      className={`w-12 h-14 sm:w-14 sm:h-15 rounded-2xl text-2xl sm:text-3xl font-black font-display flex items-center justify-center cursor-pointer ${
                        placed ? 'cookie-tile' : 'border-2 border-dashed'
                      }`}
                      style={
                        placed
                          ? won
                            ? {
                                background: '#FFFFFF',
                                border: '3px solid var(--mint)',
                                color: '#1B5E20',
                              }
                            : undefined
                          : { background: '#FFFFFF', borderColor: accent, opacity: 0.6 }
                      }
                    >
                      {placed ? placed.letter : ''}
                    </button>
                  );
                })}
              </div>

              {state.feedback && !won && (
                <p className="text-xs sm:text-sm font-extrabold text-center" style={{ color: '#9C2B10' }}>
                  {state.feedback}
                </p>
              )}

              {/* Letter cookie tray */}
              <div
                className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
                dir="rtl"
                aria-label={`${label} מגש אותיות`}
              >
                {state.tiles.map((tile) => (
                  <button
                    key={`${player}-${tile.id}`}
                    type="button"
                    disabled={tile.used || Boolean(roundWinner)}
                    onClick={() => handleSpellingTile(player, tile.id)}
                    aria-label={`${label} בחירת ${tile.letter}`}
                    className="cookie-tile w-12 h-12 sm:w-14 sm:h-14 rounded-2xl text-2xl font-black font-display flex items-center justify-center cursor-pointer disabled:opacity-20 disabled:scale-90 disabled:shadow-none"
                  >
                    {tile.letter}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={placedTiles.length === 0 || Boolean(roundWinner)}
                onClick={() => handleClear(player)}
                className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border-2 font-bold text-xs cursor-pointer disabled:opacity-40"
                style={{ background: '#FFFFFF', borderColor: accent, color: accentDark }}
              >
                <Delete className="w-3.5 h-3.5" />
                <span>ניקוי</span>
              </button>
            </div>
          );
        })()}

        {/* Missing letter task inside player's half */}
        {currentTask.type === 'missing_letter' && (() => {
          const mlTask = currentTask as MissingLetterTask;
          const isSingleWord = mlTask.before !== undefined || mlTask.after !== undefined;

          return (
            <div className="flex flex-col items-center gap-3 flex-1 justify-center">
              <div
                className="w-full rounded-2xl border-2 py-3 px-4 text-center"
                style={{ background: 'rgba(255,255,255,0.8)', borderColor: 'rgba(0,0,0,0.08)' }}
                dir="rtl"
              >
                {isSingleWord ? (
                  <div className="text-3xl sm:text-4xl font-black font-display">
                    <span>{mlTask.before}</span>
                    <span
                      className="inline-flex items-center justify-center min-w-[46px] h-12 px-1.5 rounded-xl border-2 mx-1"
                      style={
                        won
                          ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)', color: '#1B5E20' }
                          : { background: '#FFFFFF', borderColor: accent, color: accent }
                      }
                    >
                      {won ? mlTask.answer : '?'}
                    </span>
                    <span>{mlTask.after}</span>
                  </div>
                ) : (
                  <p className="text-lg sm:text-xl font-extrabold font-display leading-snug">
                    {won ? mlTask.completedDisplay : mlTask.prompt}
                  </p>
                )}
              </div>

              {state.feedback && !won && (
                <p className="text-xs sm:text-sm font-extrabold text-center" style={{ color: '#9C2B10' }}>
                  {state.feedback}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3" dir="rtl">
                {sharedOptions.map((opt) => {
                  const isWrong = state.wrongChoice === opt;
                  const isRight = won && opt === mlTask.answer;
                  return (
                    <button
                      key={`${player}-${opt}`}
                      type="button"
                      disabled={Boolean(roundWinner)}
                      onClick={() => handlePickChoice(player, opt)}
                      aria-label={`${label} בחירת ${opt}`}
                      className="cookie-tile min-w-[82px] sm:min-w-[96px] h-16 sm:h-20 px-4 rounded-2xl text-2xl sm:text-3xl font-black font-display flex items-center justify-center cursor-pointer"
                      style={
                        isRight
                          ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)', color: '#1B5E20' }
                          : isWrong
                            ? { background: '#FFE4DC', borderColor: '#D96B52', color: '#802B19' }
                            : undefined
                      }
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Meaning task inside player's half */}
        {currentTask.type === 'meaning' && (() => {
          const mnTask = currentTask as MeaningTask;

          return (
            <div className="flex flex-col items-center gap-3 flex-1 justify-center">
              {state.feedback && !won && (
                <p className="text-xs sm:text-sm font-extrabold text-center" style={{ color: '#9C2B10' }}>
                  {state.feedback}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full" dir="rtl">
                {sharedOptions.map((opt) => {
                  const isWrong = state.wrongChoice === opt;
                  const isRight = won && opt === mnTask.answer;
                  return (
                    <button
                      key={`${player}-${opt}`}
                      type="button"
                      disabled={Boolean(roundWinner)}
                      onClick={() => handlePickChoice(player, opt)}
                      aria-label={`${label} בחירת ${opt}`}
                      className="cookie-tile min-h-[60px] sm:min-h-[70px] px-3 py-2 rounded-2xl text-lg sm:text-2xl font-black font-display flex items-center justify-center text-center cursor-pointer"
                      style={
                        isRight
                          ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)', color: '#1B5E20' }
                          : isWrong
                            ? { background: '#FFE4DC', borderColor: '#D96B52', color: '#802B19' }
                            : undefined
                      }
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
        {/* Letter recognition task inside player's half */}
        {currentTask.type === 'letter_recognition' && (() => {
          const lrTask = currentTask as LetterRecognitionTask;

          return (
            <div className="flex flex-col items-center gap-3 flex-1 justify-center">
              {state.feedback && !won && (
                <p className="text-xs sm:text-sm font-extrabold text-center" style={{ color: '#9C2B10' }}>
                  {state.feedback}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3" dir="rtl">
                {sharedOptions.map((opt) => {
                  const isWrong = state.wrongChoice === opt;
                  const isRight = won && opt === lrTask.answer;
                  return (
                    <button
                      key={`${player}-${opt}`}
                      type="button"
                      disabled={Boolean(roundWinner)}
                      onClick={() => handlePickChoice(player, opt)}
                      aria-label={`${label} בחירת האות ${opt}`}
                      className="cookie-tile min-w-[84px] sm:min-w-[104px] h-20 sm:h-24 px-4 rounded-2xl text-4xl sm:text-5xl font-black font-display flex items-center justify-center cursor-pointer"
                      style={
                        isRight
                          ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)', color: '#1B5E20' }
                          : isWrong
                            ? { background: '#FFE4DC', borderColor: '#D96B52', color: '#802B19' }
                            : undefined
                      }
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </section>
    );
  };

  return (
    <div className="bakery-wall-pattern min-h-dvh flex flex-col justify-between relative">
      {/* Top awning */}
      <div className="awning-stripes h-5 sm:h-7 w-full border-b-4 shrink-0" style={{ borderColor: 'var(--awning-trim)' }} />

      {/* Header bar */}
      <header
        className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2 flex-wrap"
        aria-label="מצב דו-קרב"
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="px-3.5 py-1.5 rounded-2xl border-2 font-black font-display text-sm sm:text-base tabular-nums"
            style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
          >
            סיבוב {Math.min(roundIndex + 1, DUO_TOTAL_ROUNDS)} / {DUO_TOTAL_ROUNDS}
          </div>
          <span
            className="text-sm sm:text-base font-extrabold"
            style={{ color: document.documentElement.dataset.theme === 'space' ? '#F3EEFF' : 'var(--ink)' }}
          >
            {DIFFICULTY_META[difficulty].label} ({DIFFICULTY_META[difficulty].grades})
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'הפעלת צלילים' : 'השתקת צלילים'}
            className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
          >
            {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="השהיית המשחק"
            className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
          >
            <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            onClick={onGoHome}
            aria-label="חזרה למסך הפתיחה"
            className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
          >
            <Home className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      {/* Shared Order + Dual Split Stations */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pb-5 flex flex-col gap-3 sm:gap-4 justify-center">
        {/* Shared Customer Order */}
        <div
          key={`duo-order-${currentTask.id}`}
          className="w-full max-w-2xl mx-auto rounded-3xl border-3 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shadow-md anim-customer-enter"
          style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)', color: 'var(--ink)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <CustomerArt
              id={currentCustomer.id}
              mood={roundWinner ? 'happy' : 'waiting'}
              className="w-16 h-16 sm:w-20 sm:h-20 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
                הַזְמָנָה מְשֻׁתֶּפֶת · {currentTask.categoryLabel}
              </div>
              <p className="text-base sm:text-xl font-black font-display leading-snug">
                {currentTask.type === 'letter_recognition'
                  ? currentTask.subKind === 'hear_letter'
                    ? 'הַקְשִׁיבוּ לָאוֹת וּבִחְרוּ אֶת הָעוּגִיָּה!'
                    : currentTask.letterGroup === 'finals'
                      ? 'בְּאֵיזוֹ אוֹת סוֹפִית נִגְמֶרֶת הַתְּמוּנָה?'
                      : 'בְּאֵיזוֹ אוֹת מַתְחִילָה הַתְּמוּנָה?'
                  : currentTask.type === 'spelling'
                    ? currentTask.clue
                    : currentTask.type === 'missing_letter'
                      ? 'הַשְׁלִימוּ אֶת הָעוּגִיָּה הַחֲסֵרָה!'
                      : `${currentTask.prompt} ${currentTask.targetHighlight}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isVoiceActive && (
              <button
                type="button"
                onClick={() =>
                  bakerySpeech.speak(
                    getTaskNarrationText(currentTask, readingSettings.useNiqqudForTts),
                    {
                      rate: readingSettings.speechRate,
                      preferredVoiceURI: readingSettings.preferredVoiceURI,
                      useNiqqudForTts: readingSettings.useNiqqudForTts,
                    },
                  )
                }
                aria-label="הקראת ההזמנה"
                className="tactile-btn w-11 h-11 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
                style={{
                  background: 'var(--sky)',
                  borderColor: 'var(--sky-dark)',
                  color: '#103B54',
                }}
              >
                <Volume2 className="w-5 h-5" />
              </button>
            )}
            <span className="text-4xl sm:text-5xl shrink-0 select-none" aria-hidden="true">
              {currentTask.emoji}
            </span>
          </div>
        </div>

        {/* Side-by-side 2-player stations (stacked on small mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
          {renderPlayerStation('p1')}
          {renderPlayerStation('p2')}
        </div>
      </main>

      <div className="h-3 w-full shrink-0" style={{ background: 'var(--counter-front)' }} />
    </div>
  );
}

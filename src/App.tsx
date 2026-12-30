import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Clock,
  Flame,
  Pause,
  ShoppingBag,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { buildLetterTaskQueue } from './data/letterBank';
import { WORD_BANK } from './data/wordBank';
import {
  buildFocusedTaskQueue,
  createEmptyLearningStats,
  recordChoiceOutcome,
  recordSessionSummary,
  recordSpellingOutcome,
} from './game/analytics';
import { bakeryAudio } from './game/audio';
import {
  evaluateSpelling,
  findMatchingUnusedTileId,
  generateSpellingTiles,
  shuffleArray,
  splitHebrewWord,
  stripNiqqud,
} from './game/hebrew';
import {
  bakerySpeech,
  getLetterSpeechText,
  getSolvedNarrationText,
  getTaskNarrationText,
} from './game/speech';
import {
  ACHIEVEMENTS,
  CUSTOMERS,
  DIFFICULTY_META,
  DUO_TOTAL_ROUNDS,
  DUO_WIN_COINS,
  FRENZY_THRESHOLD,
  SPEED_SHIFT_SECONDS,
  buildBalancedTaskQueue,
  calculateOrderReward,
  evaluateAchievements,
  formatTimer,
  getComboMultiplier,
  getDuoWinner,
  getHintCost,
  isVoiceDifficulty,
  loadProgress,
  purchaseOrSelectTheme,
  purchaseUpgrade,
  saveProgress,
} from './game/rules';
import type {
  CustomerMood,
  Difficulty,
  DuoSummary,
  FocusedPracticeConfig,
  GameMode,
  GameState,
  LetterSetGroup,
  PersistentProgress,
  ReadingSettings,
  RoundSummary,
  SpellingTask,
  SpellingTile,
  ThemeId,
  UpgradeId,
  WordTask,
} from './game/types';
import { AlbumModal } from './components/AlbumModal';
import { AlphabetExplorerBoard } from './components/AlphabetExplorerBoard';
import { CoinIcon, GoldenCookieMedal } from './components/BakeryIcons';
import { CustomerArt } from './components/CustomerArt';
import { DuoGameView } from './components/DuoGameView';
import { DuoSummaryModal, PauseModal, SummaryModal } from './components/EndModal';
import { ParentDashboardModal } from './components/ParentDashboardModal';
import { ShopModal } from './components/ShopModal';
import { TaskBoard } from './components/TaskBoard';
import { TitleScreen } from './components/TitleScreen';

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function App() {
  const [progress, setProgress] = useState<PersistentProgress>(() => {
    const loaded = loadProgress();
    bakeryAudio.setMuted(loaded.muted);
    return loaded;
  });

  const [gameState, setGameState] = useState<GameState>('title');
  const [difficulty, setDifficulty] = useState<Difficulty>(progress.lastDifficulty);
  const [mode, setMode] = useState<GameMode>(progress.lastMode);

  const [shopOpen, setShopOpen] = useState(false);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [parentGateUnlocked, setParentGateUnlocked] = useState(false);
  const [focusedPractice, setFocusedPractice] = useState<FocusedPracticeConfig | null>(null);
  const [letterGroup, setLetterGroup] = useState<LetterSetGroup>('regular');
  const [lettersViewMode, setLettersViewMode] = useState<'play' | 'explore'>('play');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Active shift / session state
  const [taskQueue, setTaskQueue] = useState<WordTask[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [customerIdx, setCustomerIdx] = useState(0);
  const [customerMood, setCustomerMood] = useState<CustomerMood>('waiting');
  const [customerBubble, setCustomerBubble] = useState<string>('');

  const [score, setScore] = useState(0);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [wordsSolved, setWordsSolved] = useState(0);
  const [attemptsTotal, setAttemptsTotal] = useState(0);
  const [combo, setCombo] = useState(0);
  const [sessionBestCombo, setSessionBestCombo] = useState(0);
  const [frenzyMeter, setFrenzyMeter] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SPEED_SHIFT_SECONDS);
  const [sessionUnlockedAchievements, setSessionUnlockedAchievements] = useState<string[]>([]);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [duoSummary, setDuoSummary] = useState<DuoSummary | null>(null);

  // Per-task interactive state
  const [tiles, setTiles] = useState<SpellingTile[]>([]);
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([]);
  const [choiceOptions, setChoiceOptions] = useState<string[]>([]);
  const [hintUsed, setHintUsed] = useState(false);
  const [revealedHintMessage, setRevealedHintMessage] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'error' | 'hint' | 'success';
    text: string;
  } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);

  // Celebrations / FX
  const [coinPopup, setCoinPopup] = useState<{ id: number; text: string; frenzy?: boolean } | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);

  const nextOrderTimeoutRef = useRef<number | null>(null);
  const solvedSpeechTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const popupCounterRef = useRef(0);
  const autoStartHandledRef = useRef(false);

  const currentTask: WordTask | null = taskQueue[queueIndex] ?? null;
  const currentCustomer = CUSTOMERS[customerIdx % CUSTOMERS.length];
  const multiplier = getComboMultiplier(combo);
  const hintCost = getHintCost(progress);
  const isVoiceActiveForLevel = isVoiceDifficulty(difficulty) && progress.readingSettings.voiceEnabled;
  const speechOptions = useMemo(
    () => ({
      rate: progress.readingSettings.speechRate,
      preferredVoiceURI: progress.readingSettings.preferredVoiceURI,
      useNiqqudForTts: progress.readingSettings.useNiqqudForTts,
    }),
    [
      progress.readingSettings.preferredVoiceURI,
      progress.readingSettings.speechRate,
      progress.readingSettings.useNiqqudForTts,
    ],
  );

  // Sync theme, body state attribute, and audio mute
  useEffect(() => {
    document.documentElement.dataset.theme = progress.activeTheme;
    bakeryAudio.setMuted(progress.muted);
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Subscribe to Hebrew speech speaking state
  useEffect(() => {
    const unsubscribe = bakerySpeech.subscribe(setIsSpeaking);
    return () => {
      unsubscribe();
      bakerySpeech.stop();
    };
  }, []);

  // Cleanup pending timers on unmount
  useEffect(() => {
    return () => {
      if (nextOrderTimeoutRef.current !== null) {
        window.clearTimeout(nextOrderTimeoutRef.current);
      }
      if (solvedSpeechTimeoutRef.current !== null) {
        window.clearTimeout(solvedSpeechTimeoutRef.current);
      }
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const showAchievementToast = useCallback((achievementId: string) => {
    const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
    if (!def) return;
    setAchievementToast(def.id);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setAchievementToast(null);
    }, 3200);
  }, []);

  const setupTask = useCallback((task: WordTask) => {
    setHintUsed(false);
    setRevealedHintMessage(null);
    setFeedbackBanner(null);
    setIsSolved(false);
    setWrongChoice(null);
    setPlacedTileIds([]);
    setCustomerMood('waiting');
    setCustomerBubble('');

    if (task.type === 'spelling') {
      setTiles(generateSpellingTiles(task.word, task.distractors, task.id));
      setChoiceOptions([]);
    } else {
      setTiles([]);
      setChoiceOptions(shuffleArray(task.options));
    }
  }, []);

  const startGame = useCallback(
    (
      chosenDifficulty: Difficulty = difficulty,
      chosenMode: GameMode = mode,
      silent = false,
      focus: FocusedPracticeConfig | null = null,
      chosenLetterGroup: LetterSetGroup = letterGroup,
      chosenLettersView: 'play' | 'explore' = 'play',
    ) => {
      if (nextOrderTimeoutRef.current !== null) {
        window.clearTimeout(nextOrderTimeoutRef.current);
        nextOrderTimeoutRef.current = null;
      }
      if (solvedSpeechTimeoutRef.current !== null) {
        window.clearTimeout(solvedSpeechTimeoutRef.current);
        solvedSpeechTimeoutRef.current = null;
      }
      bakerySpeech.stop();

      const freshQueue = focus
        ? buildFocusedTaskQueue(WORD_BANK, chosenDifficulty, focus)
        : chosenDifficulty === 'letters'
          ? buildLetterTaskQueue(chosenLetterGroup)
          : buildBalancedTaskQueue(WORD_BANK, chosenDifficulty);
      setFocusedPractice(focus);
      setLetterGroup(chosenLetterGroup);
      setLettersViewMode(chosenDifficulty === 'letters' ? chosenLettersView : 'play');
      setDifficulty(chosenDifficulty);
      setMode(chosenMode);
      setTaskQueue(freshQueue);
      setQueueIndex(0);
      setCustomerIdx(Math.floor(Math.random() * CUSTOMERS.length));
      setScore(0);
      setSessionCoins(0);
      setWordsSolved(0);
      setAttemptsTotal(0);
      setCombo(0);
      setSessionBestCombo(0);
      setFrenzyMeter(0);
      setTimeLeft(SPEED_SHIFT_SECONDS);
      setSessionUnlockedAchievements([]);
      setSummary(null);
      setShopOpen(false);
      setAlbumOpen(false);
      setParentOpen(false);
      setCoinPopup(null);

      setProgress((prev) => ({
        ...prev,
        lastDifficulty: chosenDifficulty,
        lastMode: chosenMode,
      }));

      if (freshQueue[0]) {
        setupTask(freshQueue[0]);
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setGameState('playing');
      if (!silent) {
        bakeryAudio.playDoughClick();
      }
    },
    [difficulty, letterGroup, mode, setupTask],
  );

  // Auto-read each new customer order on easy level only
  useEffect(() => {
    if (
      gameState !== 'playing' ||
      mode === 'duo' ||
      !currentTask ||
      isSolved ||
      shopOpen ||
      albumOpen ||
      parentOpen ||
      (difficulty === 'letters' && lettersViewMode === 'explore') ||
      !isVoiceActiveForLevel ||
      !progress.readingSettings.autoReadOrders
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      bakerySpeech.speak(
        getTaskNarrationText(currentTask, speechOptions.useNiqqudForTts),
        speechOptions,
      );
    }, 260);
    return () => window.clearTimeout(timer);
  }, [
    albumOpen,
    currentTask,
    difficulty,
    gameState,
    isSolved,
    isVoiceActiveForLevel,
    lettersViewMode,
    mode,
    parentOpen,
    progress.readingSettings.autoReadOrders,
    shopOpen,
    speechOptions,
  ]);

  // Support ?autostart=1 (&mode=duo / &difficulty=letters|easy / &group=finals / &view=explore)
  useEffect(() => {
    if (autoStartHandledRef.current) return;
    autoStartHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const paramDiff = params.get('difficulty');
    const paramMode = params.get('mode');
    const paramGroup = params.get('group');
    const paramView = params.get('view');
    const resolvedDiff: Difficulty =
      paramDiff === 'letters' ||
      paramDiff === 'easy' ||
      paramDiff === 'medium' ||
      paramDiff === 'hard'
        ? paramDiff
        : difficulty;
    const resolvedMode: GameMode =
      paramMode === 'relaxed' || paramMode === 'speed' || paramMode === 'duo'
        ? paramMode
        : mode;
    const resolvedGroup: LetterSetGroup = paramGroup === 'finals' ? 'finals' : 'regular';
    const resolvedView: 'play' | 'explore' = paramView === 'explore' ? 'explore' : 'play';

    if (params.get('autostart') === '1') {
      startGame(resolvedDiff, resolvedMode, true, null, resolvedGroup, resolvedView);
    }
  }, [difficulty, mode, startGame]);

  const handleFinishDuo = useCallback(
    (p1Score: number, p2Score: number) => {
      const winner = getDuoWinner(p1Score, p2Score);
      const coinsBonus = DUO_WIN_COINS;
      setDuoSummary({
        difficulty,
        totalRounds: DUO_TOTAL_ROUNDS,
        p1Score,
        p2Score,
        winner,
        coinsBonus,
      });
      setSummary(null);
      setProgress((prev) => ({ ...prev, coins: prev.coins + coinsBonus }));
      setGameState('gameover');
      bakeryAudio.playShiftEnd();
    },
    [difficulty],
  );

  const handleDuoRoundWon = useCallback((task: WordTask) => {
    setProgress((prev) => {
      const updated: PersistentProgress = {
        ...prev,
        totalCorrect: prev.totalCorrect + 1,
        spellingCorrect: prev.spellingCorrect + (task.type === 'spelling' ? 1 : 0),
        confusingCorrect:
          prev.confusingCorrect +
          (task.type === 'missing_letter' && task.isConfusingPair ? 1 : 0),
        hardCorrect: prev.hardCorrect + (difficulty === 'hard' ? 1 : 0),
      };
      const newlyUnlocked = evaluateAchievements(updated);
      if (newlyUnlocked.length > 0) {
        updated.unlockedAchievements = [...updated.unlockedAchievements, ...newlyUnlocked];
        showAchievementToast(newlyUnlocked[0]);
      }
      return updated;
    });
  }, [difficulty, showAchievementToast]);

  const finishSession = useCallback(() => {
    if (nextOrderTimeoutRef.current !== null) {
      window.clearTimeout(nextOrderTimeoutRef.current);
      nextOrderTimeoutRef.current = null;
    }
    if (solvedSpeechTimeoutRef.current !== null) {
      window.clearTimeout(solvedSpeechTimeoutRef.current);
      solvedSpeechTimeoutRef.current = null;
    }

    const prevBest = progress.highScores[difficulty];
    const isNewBest = score > prevBest && score > 0;
    const nextBest = Math.max(prevBest, score);

    setProgress((prev) => ({
      ...prev,
      highScores: isNewBest
        ? {
            ...prev.highScores,
            [difficulty]: nextBest,
          }
        : prev.highScores,
      learningStats:
        attemptsTotal > 0
          ? recordSessionSummary(prev.learningStats, {
              date: new Date().toISOString(),
              difficulty,
              mode,
              solved: wordsSolved,
              attempts: attemptsTotal,
              focusedLetters: focusedPractice?.letters,
            })
          : prev.learningStats,
    }));

    setSummary({
      mode,
      difficulty,
      score,
      bestScore: nextBest,
      isNewBest,
      wordsSolved,
      coinsEarned: sessionCoins,
      bestCombo: sessionBestCombo,
      accuracyPercent:
        attemptsTotal > 0 ? Math.min(100, Math.round((wordsSolved / attemptsTotal) * 100)) : 100,
      newlyUnlockedAchievements: sessionUnlockedAchievements,
    });
    setGameState('gameover');
    bakeryAudio.playShiftEnd();
  }, [
    attemptsTotal,
    difficulty,
    focusedPractice?.letters,
    mode,
    progress.highScores,
    score,
    sessionBestCombo,
    sessionCoins,
    sessionUnlockedAchievements,
    wordsSolved,
  ]);

  // Speed Shift 2-minute timer (freezes during pause, explorer board, or modals)
  useEffect(() => {
    if (
      gameState !== 'playing' ||
      mode !== 'speed' ||
      shopOpen ||
      albumOpen ||
      parentOpen ||
      (difficulty === 'letters' && lettersViewMode === 'explore')
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [gameState, mode, shopOpen, albumOpen, parentOpen, difficulty, lettersViewMode]);

  useEffect(() => {
    if (gameState === 'playing' && mode === 'speed' && timeLeft === 0) {
      finishSession();
    }
  }, [gameState, mode, timeLeft, finishSession]);

  const advanceToNextOrder = useCallback(() => {
    if (solvedSpeechTimeoutRef.current !== null) {
      window.clearTimeout(solvedSpeechTimeoutRef.current);
      solvedSpeechTimeoutRef.current = null;
    }
    const nextIdx = queueIndex + 1;
    let activeQueue = taskQueue;
    let resolvedIndex = nextIdx;

    if (nextIdx >= taskQueue.length) {
      activeQueue = focusedPractice
        ? buildFocusedTaskQueue(WORD_BANK, difficulty, focusedPractice)
        : difficulty === 'letters'
          ? buildLetterTaskQueue(letterGroup)
          : buildBalancedTaskQueue(WORD_BANK, difficulty);
      setTaskQueue(activeQueue);
      resolvedIndex = 0;
    }

    setQueueIndex(resolvedIndex);
    setCustomerIdx((prev) => (prev + 1) % CUSTOMERS.length);
    if (activeQueue[resolvedIndex]) {
      setupTask(activeQueue[resolvedIndex]);
    }
  }, [difficulty, focusedPractice, letterGroup, queueIndex, setupTask, taskQueue]);

  const handleCorrectAnswer = useCallback(
    (task: WordTask) => {
      const nextCombo = combo + 1;
      const reward = calculateOrderReward({
        difficulty,
        newCombo: nextCombo,
        prevFrenzyMeter: frenzyMeter,
        upgrades: progress.upgrades,
        usedHint: hintUsed,
      });

      setIsSolved(true);
      setWrongChoice(null);
      setAttemptsTotal((prev) => prev + 1);
      setWordsSolved((prev) => prev + 1);
      setCombo(nextCombo);
      setSessionBestCombo((prev) => Math.max(prev, nextCombo));
      setFrenzyMeter(reward.nextFrenzyMeter);
      setScore((prev) => prev + reward.pointsEarned);
      setSessionCoins((prev) => prev + reward.coinsEarned);
      setCustomerMood('happy');
      setCustomerBubble(pickRandom(currentCustomer.happyQuotes));
      setFeedbackBanner({
        kind: 'success',
        text: reward.triggeredFrenzy
          ? `טירוף מאפייה! +${reward.coinsEarned} מטבעות (כולל בונוס!)`
          : `מושלם! +${reward.coinsEarned} מטבעות · +${reward.pointsEarned} נקודות`,
      });

      popupCounterRef.current += 1;
      setCoinPopup({
        id: popupCounterRef.current,
        text: `+${reward.coinsEarned}`,
        frenzy: reward.triggeredFrenzy,
      });
      setBurstKey((prev) => prev + 1);

      bakeryAudio.playOvenDing();
      bakeryAudio.playCashRegister();
      if (reward.triggeredFrenzy) {
        bakeryAudio.playFrenzyStart();
      } else if (nextCombo >= 3) {
        bakeryAudio.playComboChime(nextCombo);
      }

      if (solvedSpeechTimeoutRef.current !== null) {
        window.clearTimeout(solvedSpeechTimeoutRef.current);
        solvedSpeechTimeoutRef.current = null;
      }
      if (isVoiceActiveForLevel) {
        solvedSpeechTimeoutRef.current = window.setTimeout(() => {
          solvedSpeechTimeoutRef.current = null;
          bakerySpeech.speak(
            getSolvedNarrationText(task, speechOptions.useNiqqudForTts),
            speechOptions,
          );
        }, 280);
      }

      // Persist stats & evaluate Golden Cookie achievements
      setProgress((prev) => {
        const nextScoreBest = Math.max(prev.highScores[difficulty], score + reward.pointsEarned);
        const updated: PersistentProgress = {
          ...prev,
          coins: prev.coins + reward.coinsEarned,
          highScores: { ...prev.highScores, [difficulty]: nextScoreBest },
          bestCombo: Math.max(prev.bestCombo, nextCombo),
          totalCorrect: prev.totalCorrect + 1,
          spellingCorrect: prev.spellingCorrect + (task.type === 'spelling' ? 1 : 0),
          confusingCorrect:
            prev.confusingCorrect +
            (task.type === 'missing_letter' && task.isConfusingPair ? 1 : 0),
          hardCorrect: prev.hardCorrect + (difficulty === 'hard' ? 1 : 0),
          frenzyCount: prev.frenzyCount + (reward.triggeredFrenzy ? 1 : 0),
          learningStats:
            task.type === 'spelling'
              ? recordSpellingOutcome(prev.learningStats, task, true, { ok: true }, [])
              : recordChoiceOutcome(prev.learningStats, task, true, task.answer),
        };
        const newlyUnlocked = evaluateAchievements(updated);
        if (newlyUnlocked.length > 0) {
          updated.unlockedAchievements = [...updated.unlockedAchievements, ...newlyUnlocked];
          setSessionUnlockedAchievements((sPrev) => Array.from(new Set([...sPrev, ...newlyUnlocked])));
          showAchievementToast(newlyUnlocked[0]);
        }
        return updated;
      });

      if (nextOrderTimeoutRef.current !== null) {
        window.clearTimeout(nextOrderTimeoutRef.current);
      }
      nextOrderTimeoutRef.current = window.setTimeout(
        () => {
          advanceToNextOrder();
        },
        task.type === 'letter_recognition' ? 2300 : 1350,
      );
    },
    [
      advanceToNextOrder,
      combo,
      currentCustomer.happyQuotes,
      difficulty,
      frenzyMeter,
      hintUsed,
      isVoiceActiveForLevel,
      progress.upgrades,
      score,
      showAchievementToast,
      speechOptions,
    ],
  );

  const handleGentleError = useCallback(
    (message: string, wrongOpt?: string) => {
      bakeryAudio.playGentleError();
      setAttemptsTotal((prev) => prev + 1);
      setCombo(0);
      setCustomerMood('encouraging');
      setCustomerBubble(pickRandom(currentCustomer.encouragingQuotes));
      setFeedbackBanner({ kind: 'error', text: message });
      setShakeKey((prev) => prev + 1);
      if (wrongOpt) {
        setWrongChoice(wrongOpt);
      }
    },
    [currentCustomer.encouragingQuotes],
  );

  const handlePickSpellingTile = useCallback(
    (tileId: string) => {
      if (!currentTask || currentTask.type !== 'spelling' || isSolved) return;
      const targetLen = splitHebrewWord(currentTask.word).length;
      if (placedTileIds.length >= targetLen) return;

      const tile = tiles.find((t) => t.id === tileId);
      if (!tile || tile.used) return;

      bakeryAudio.playDoughClick();
      if (isVoiceActiveForLevel && progress.readingSettings.readLettersOnTap) {
        bakerySpeech.speakLetter(tile.letter, speechOptions);
      }
      setTiles((prev) => prev.map((t) => (t.id === tileId ? { ...t, used: true } : t)));
      setPlacedTileIds((prev) => [...prev, tileId]);
      setFeedbackBanner(null);
    },
    [
      currentTask,
      isSolved,
      isVoiceActiveForLevel,
      placedTileIds.length,
      progress.readingSettings.readLettersOnTap,
      speechOptions,
      tiles,
    ],
  );

  const handleRemoveSlot = useCallback(
    (slotIndex: number) => {
      if (isSolved) return;
      const tileId = placedTileIds[slotIndex];
      if (!tileId) return;
      bakeryAudio.playReturnTile();
      setPlacedTileIds((prev) => prev.filter((_, idx) => idx !== slotIndex));
      setTiles((prev) => prev.map((t) => (t.id === tileId ? { ...t, used: false } : t)));
      setFeedbackBanner(null);
    },
    [isSolved, placedTileIds],
  );

  const handleClearSlots = useCallback(() => {
    if (isSolved || placedTileIds.length === 0) return;
    bakeryAudio.playReturnTile();
    setPlacedTileIds([]);
    setTiles((prev) => prev.map((t) => ({ ...t, used: false })));
    setFeedbackBanner(null);
  }, [isSolved, placedTileIds.length]);

  const handleSubmitSpelling = useCallback(() => {
    if (!currentTask || currentTask.type !== 'spelling' || isSolved) return;
    const chosenLetters = placedTileIds
      .map((id) => tiles.find((t) => t.id === id)?.letter ?? '')
      .filter(Boolean);

    const result = evaluateSpelling(currentTask.word, chosenLetters);
    if (result.ok) {
      handleCorrectAnswer(currentTask);
    } else {
      setProgress((prev) => ({
        ...prev,
        learningStats: recordSpellingOutcome(
          prev.learningStats,
          currentTask,
          false,
          result,
          chosenLetters,
        ),
      }));
      handleGentleError(result.hint ?? 'כמעט! נסו לסדר את האותיות מחדש.');
    }
  }, [currentTask, handleCorrectAnswer, handleGentleError, isSolved, placedTileIds, tiles]);

  const handlePickChoice = useCallback(
    (choice: string) => {
      if (!currentTask || currentTask.type === 'spelling' || isSolved) return;
      if (choice === currentTask.answer) {
        handleCorrectAnswer(currentTask);
      } else {
        setProgress((prev) => ({
          ...prev,
          learningStats: recordChoiceOutcome(prev.learningStats, currentTask, false, choice),
        }));
        if (currentTask.type === 'letter_recognition') {
          const chosenName = getLetterSpeechText(choice, speechOptions.useNiqqudForTts);
          handleGentleError(`בחרתם את האות ${chosenName} — נסו להקשיב שוב ולבחור עוגייה אחרת.`, choice);
          if (isVoiceActiveForLevel) {
            bakerySpeech.speak(`בחרתם את האות ${chosenName}. נסו שוב.`, speechOptions);
          }
        } else {
          handleGentleError('כמעט! קראו שוב את ההזמנה או לחצו על רמז.', choice);
        }
      }
    },
    [currentTask, handleCorrectAnswer, handleGentleError, isSolved, isVoiceActiveForLevel, speechOptions],
  );

  const handleRequestHint = useCallback(() => {
    if (!currentTask || isSolved) return;
    const cost = getHintCost(progress);

    if (!hintUsed && cost > 0 && progress.coins < cost) {
      setFeedbackBanner({
        kind: 'hint',
        text: `צריך ${cost} מטבעות לרמז — אפשר לקנות את העוזר הרובוטי בחנות לרמזים חינם!`,
      });
      return;
    }

    if (!hintUsed && cost > 0) {
      setProgress((prev) => ({ ...prev, coins: Math.max(0, prev.coins - cost) }));
    }

    bakeryAudio.playHint();
    setHintUsed(true);

    // For spelling tasks, reveal the next expected letter right into the baking tray!
    if (currentTask.type === 'spelling') {
      const targetLetters = splitHebrewWord(currentTask.word);
      const nextSlot = placedTileIds.findIndex((id, idx) => {
        const ch = tiles.find((t) => t.id === id)?.letter ?? '';
        return stripNiqqud(ch) !== targetLetters[idx];
      });
      const revealIndex = nextSlot === -1 ? placedTileIds.length : nextSlot;
      const neededLetter = targetLetters[revealIndex];

      if (neededLetter) {
        const unusedCorrect = tiles.find(
          (t) => !t.used && stripNiqqud(t.letter) === neededLetter,
        );
        if (unusedCorrect && nextSlot === -1) {
          setTiles((prev) =>
            prev.map((t) => (t.id === unusedCorrect.id ? { ...t, used: true } : t)),
          );
          setPlacedTileIds((prev) => [...prev, unusedCorrect.id]);
        }
        setRevealedHintMessage(`רמז: האות ה-${revealIndex + 1} היא "${neededLetter}" · ${currentTask.hintText}`);
        setFeedbackBanner({
          kind: 'hint',
          text: `רמז: האות ה-${revealIndex + 1} היא "${neededLetter}" · ${currentTask.hintText}`,
        });
        return;
      }
    }

    setRevealedHintMessage(`רמז: ${currentTask.hintText}`);
    setFeedbackBanner({ kind: 'hint', text: `רמז: ${currentTask.hintText}` });
  }, [currentTask, hintUsed, isSolved, placedTileIds, progress, tiles]);

  const handleBuyUpgrade = useCallback(
    (id: UpgradeId) => {
      const res = purchaseUpgrade(progress, id);
      if (res.ok) {
        bakeryAudio.playPurchase();
        const freshUnlocked = res.progress.unlockedAchievements.filter(
          (a) => !progress.unlockedAchievements.includes(a),
        );
        setProgress(res.progress);
        if (freshUnlocked[0]) showAchievementToast(freshUnlocked[0]);
      }
    },
    [progress, showAchievementToast],
  );

  const handleSelectTheme = useCallback(
    (id: ThemeId) => {
      const res = purchaseOrSelectTheme(progress, id);
      if (res.ok) {
        bakeryAudio.playPurchase();
        const freshUnlocked = res.progress.unlockedAchievements.filter(
          (a) => !progress.unlockedAchievements.includes(a),
        );
        setProgress(res.progress);
        if (freshUnlocked[0]) showAchievementToast(freshUnlocked[0]);
      }
    },
    [progress, showAchievementToast],
  );

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleUpdateReadingSettings = useCallback((patch: Partial<ReadingSettings>) => {
    setProgress((prev) => ({
      ...prev,
      readingSettings: {
        ...prev.readingSettings,
        ...patch,
      },
    }));
  }, []);

  const handleResetLearningStats = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      learningStats: createEmptyLearningStats(),
    }));
  }, []);

  const handleStartFocusedPractice = useCallback(
    (config: FocusedPracticeConfig) => {
      startGame(difficulty, 'relaxed', false, config);
    },
    [difficulty, startGame],
  );

  const handleSwitchLetterGroup = useCallback(
    (nextGroup: LetterSetGroup) => {
      if (nextGroup === letterGroup) return;
      bakeryAudio.playDoughClick();
      if (solvedSpeechTimeoutRef.current !== null) {
        window.clearTimeout(solvedSpeechTimeoutRef.current);
        solvedSpeechTimeoutRef.current = null;
      }
      bakerySpeech.stop();
      setLetterGroup(nextGroup);
      if (difficulty === 'letters') {
        if (nextOrderTimeoutRef.current !== null) {
          window.clearTimeout(nextOrderTimeoutRef.current);
          nextOrderTimeoutRef.current = null;
        }
        const freshQueue = buildLetterTaskQueue(nextGroup);
        setTaskQueue(freshQueue);
        setQueueIndex(0);
        if (freshQueue[0]) {
          setupTask(freshQueue[0]);
        }
      }
    },
    [difficulty, letterGroup, setupTask],
  );

  const handleSwitchLettersView = useCallback((nextView: 'play' | 'explore') => {
    bakeryAudio.playDoughClick();
    if (solvedSpeechTimeoutRef.current !== null) {
      window.clearTimeout(solvedSpeechTimeoutRef.current);
      solvedSpeechTimeoutRef.current = null;
    }
    bakerySpeech.stop();
    setLettersViewMode(nextView);
  }, []);

  const handleSpeakCurrentOrder = useCallback(() => {
    if (!currentTask || !isVoiceActiveForLevel) return;
    bakerySpeech.speak(
      getTaskNarrationText(currentTask, speechOptions.useNiqqudForTts),
      speechOptions,
    );
  }, [currentTask, isVoiceActiveForLevel, speechOptions]);

  const handleSpeakWord = useCallback(
    (word: string) => {
      if (!isVoiceActiveForLevel) return;
      bakerySpeech.speak(word, speechOptions);
    },
    [isVoiceActiveForLevel, speechOptions],
  );

  // Unified keyboard support (Hebrew letters, Backspace, Enter, Space, Escape/P, M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M' || e.key === 'צ') {
        if (gameState !== 'playing' || currentTask?.type !== 'spelling') {
          handleToggleMute();
          return;
        }
      }

      if (e.key === 'Escape') {
        if (parentOpen) {
          setParentOpen(false);
          return;
        }
        if (shopOpen) {
          setShopOpen(false);
          return;
        }
        if (albumOpen) {
          setAlbumOpen(false);
          return;
        }
        if (gameState === 'playing') {
          setGameState('paused');
        } else if (gameState === 'paused') {
          setGameState('playing');
        }
        return;
      }

      if (shopOpen || albumOpen || parentOpen) return;

      if (gameState === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame(difficulty, mode);
        }
        return;
      }

      if (gameState === 'playing' && (e.key === 'p' || e.key === 'P')) {
        setGameState('paused');
        return;
      }

      if (gameState === 'playing' && mode !== 'duo' && currentTask?.type === 'spelling' && !isSolved) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (placedTileIds.length > 0) {
            handleRemoveSlot(placedTileIds.length - 1);
          }
          return;
        }
        if (e.key === 'Enter') {
          const targetLen = splitHebrewWord((currentTask as SpellingTask).word).length;
          if (placedTileIds.length === targetLen) {
            e.preventDefault();
            handleSubmitSpelling();
          }
          return;
        }
        if (e.key.length === 1 && /[\u05D0-\u05EA]/.test(e.key)) {
          const tileId = findMatchingUnusedTileId(tiles, e.key);
          if (tileId) {
            e.preventDefault();
            handlePickSpellingTile(tileId);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    albumOpen,
    currentTask,
    difficulty,
    gameState,
    handlePickSpellingTile,
    handleRemoveSlot,
    handleSubmitSpelling,
    handleToggleMute,
    isSolved,
    mode,
    parentOpen,
    placedTileIds.length,
    shopOpen,
    startGame,
    tiles,
  ]);

  const starBurstVectors = useMemo(
    () => [
      { tx: '-62px', ty: '-54px', emoji: '⭐' },
      { tx: '64px', ty: '-48px', emoji: '✨' },
      { tx: '-26px', ty: '-72px', emoji: '💖' },
      { tx: '30px', ty: '-70px', emoji: '🌟' },
      { tx: '-76px', ty: '-12px', emoji: '✨' },
      { tx: '78px', ty: '-10px', emoji: '⭐' },
    ],
    [],
  );

  const unlockedToastDef = achievementToast
    ? ACHIEVEMENTS.find((a) => a.id === achievementToast)
    : null;

  return (
    <div className="min-h-dvh w-full relative overflow-x-hidden">
      {gameState === 'title' ? (
        <TitleScreen
          progress={progress}
          difficulty={difficulty}
          mode={mode}
          onSelectDifficulty={setDifficulty}
          onSelectMode={setMode}
          onStart={() => startGame(difficulty, mode)}
          onOpenShop={() => setShopOpen(true)}
          onOpenAlbum={() => setAlbumOpen(true)}
          onOpenParents={() => setParentOpen(true)}
          onToggleMute={handleToggleMute}
        />
      ) : mode === 'duo' && taskQueue.length > 0 ? (
        <DuoGameView
          difficulty={difficulty}
          taskQueue={taskQueue}
          muted={progress.muted}
          readingSettings={progress.readingSettings}
          onToggleMute={handleToggleMute}
          onPause={() => setGameState('paused')}
          onGoHome={() => setGameState('title')}
          onFinishDuo={handleFinishDuo}
          onRoundWon={handleDuoRoundWon}
        />
      ) : (
        <div className="bakery-wall-pattern min-h-dvh flex flex-col justify-between relative">
          {/* Top Striped Awning */}
          <div className="awning-stripes h-6 sm:h-8 w-full border-b-4 shrink-0" style={{ borderColor: 'var(--awning-trim)' }} />

          {/* Unified Compact Perimeter HUD */}
          <header
            className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2 flex-wrap z-20"
            aria-label="לוח מצב המשחק"
          >
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 font-extrabold tabular-nums text-base sm:text-lg shadow-sm"
                style={{ background: 'var(--hud-bg)', borderColor: 'var(--butter-dark)', color: 'var(--ink)' }}
                aria-label={`מטבעות: ${progress.coins}`}
              >
                <CoinIcon className="w-5 h-5" />
                <span>{progress.coins}</span>
              </div>

              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 font-extrabold tabular-nums text-sm sm:text-base shadow-sm"
                style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
                aria-label={`ניקוד: ${score}`}
              >
                <span style={{ color: 'var(--ink-muted)' }}>ניקוד</span>
                <span>{score}</span>
              </div>

              {mode === 'speed' && (
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 font-black tabular-nums text-sm sm:text-base shadow-sm ${
                    timeLeft <= 20 ? 'anim-shake' : ''
                  }`}
                  style={{
                    background: timeLeft <= 20 ? '#FFE4DC' : 'var(--hud-bg)',
                    borderColor: timeLeft <= 20 ? '#E53935' : 'var(--accent)',
                    color: timeLeft <= 20 ? '#B71C1C' : 'var(--ink)',
                  }}
                  aria-label={`זמן שנותר: ${formatTimer(timeLeft)}`}
                >
                  <Clock className="w-4 h-4" />
                  <span>{formatTimer(timeLeft)}</span>
                </div>
              )}

              {combo >= 2 && (
                <div
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border-2 font-black tabular-nums text-sm"
                  style={{
                    background: 'var(--butter)',
                    borderColor: 'var(--butter-dark)',
                    color: '#4E342E',
                  }}
                >
                  <Flame className="w-4 h-4" style={{ color: '#E65100' }} />
                  <span>
                    רצף {combo} (x{multiplier})
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {mode === 'relaxed' && (
                <button
                  type="button"
                  onClick={finishSession}
                  className="tactile-btn px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border-2 border-b-4 font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                  style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
                >
                  סיכום
                </button>
              )}

              <button
                type="button"
                onClick={() => setShopOpen(true)}
                aria-label="חנות המאפייה"
                className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--accent)' }}
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={() => setAlbumOpen(true)}
                aria-label="אלבום עוגיות הזהב"
                className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--butter-dark)' }}
              >
                <Award className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={progress.muted ? 'הפעלת צלילים' : 'השתקת צלילים'}
                className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
              >
                {progress.muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setGameState('paused')}
                aria-label="השהיית המשחק"
                className="tactile-btn w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--hud-bg)', borderColor: 'var(--hud-border)', color: 'var(--ink)' }}
              >
                <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </header>

          {/* Main Bakery Counter Scene */}
          <main className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 flex flex-col justify-center gap-4 pb-6 relative">
            {/* Optional Focused Practice Banner */}
            {focusedPractice && (
              <div
                className="w-full max-w-lg mx-auto flex items-center justify-between gap-3 px-4 py-2 rounded-2xl border-2 text-xs sm:text-sm font-bold"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--sky-dark)',
                  color: 'var(--ink)',
                }}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Target className="w-4 h-4 shrink-0" style={{ color: 'var(--sky-dark)' }} />
                  <span className="truncate">
                    תרגול ממוקד: {focusedPractice.label ?? focusedPractice.letters.join(' · ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => startGame(difficulty, 'relaxed', false, null)}
                  className="underline font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                  style={{ color: 'var(--sky-dark)' }}
                >
                  חזרה לרגיל
                </button>
              </div>
            )}

            {/* Beginner Letters Mode Switcher (Play / Explorer & Regular / Finals) */}
            {difficulty === 'letters' && (
              <div className="w-full max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-2.5">
                <div
                  role="tablist"
                  aria-label="מצב תרגול אותיות"
                  className="inline-flex p-1 rounded-2xl border-2"
                  style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lettersViewMode === 'play'}
                    onClick={() => handleSwitchLettersView('play')}
                    className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
                    style={
                      lettersViewMode === 'play'
                        ? { background: 'var(--accent)', color: '#FFFFFF' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    משחק אותיות
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lettersViewMode === 'explore'}
                    onClick={() => handleSwitchLettersView('explore')}
                    className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
                    style={
                      lettersViewMode === 'explore'
                        ? { background: 'var(--sky-dark)', color: '#FFFFFF' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    לוח אותיות פתוח
                  </button>
                </div>

                <div
                  role="tablist"
                  aria-label="בחירת קבוצת אותיות"
                  className="inline-flex p-1 rounded-2xl border-2"
                  style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={letterGroup === 'regular'}
                    onClick={() => handleSwitchLetterGroup('regular')}
                    className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
                    style={
                      letterGroup === 'regular'
                        ? { background: 'var(--butter)', color: '#4E342E' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    22 רגילות
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={letterGroup === 'finals'}
                    onClick={() => handleSwitchLetterGroup('finals')}
                    className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
                    style={
                      letterGroup === 'finals'
                        ? { background: 'var(--butter)', color: '#4E342E' }
                        : { color: 'var(--ink-muted)' }
                    }
                  >
                    5 סופיות
                  </button>
                </div>
              </div>
            )}

            {/* Bakery Frenzy Progress Bar */}
            {!(difficulty === 'letters' && lettersViewMode === 'explore') && (
              <div className="w-full max-w-md mx-auto flex items-center gap-2.5">
              <span
                className="text-xs font-extrabold whitespace-nowrap"
                style={{ color: progress.activeTheme === 'space' ? '#F3EEFF' : 'var(--ink)' }}
              >
                טירוף מאפייה
              </span>
              <div
                className="flex-1 h-3 rounded-full overflow-hidden border"
                style={{ background: 'rgba(255,255,255,0.65)', borderColor: 'var(--surface-border)' }}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={FRENZY_THRESHOLD}
                aria-valuenow={frenzyMeter}
                aria-label="מד טירוף מאפייה"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${(frenzyMeter / FRENZY_THRESHOLD) * 100}%`,
                    background: 'linear-gradient(90deg, #FFB300 0%, #EC407A 100%)',
                  }}
                />
              </div>
              <span
                className="text-xs font-black tabular-nums"
                style={{ color: progress.activeTheme === 'space' ? '#F3EEFF' : 'var(--ink)' }}
              >
                {frenzyMeter}/{FRENZY_THRESHOLD}
              </span>
            </div>
            )}

            {/* Customer & Order Speech Bubble */}
            {currentTask && !(difficulty === 'letters' && lettersViewMode === 'explore') && (
              <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 anim-customer-enter" key={`cust-${currentTask.id}`}>
                <div className="relative shrink-0 flex flex-col items-center">
                  <CustomerArt
                    id={currentCustomer.id}
                    mood={customerMood}
                    className={`w-24 h-24 sm:w-28 sm:h-28 ${customerMood === 'waiting' ? 'anim-float' : ''}`}
                  />
                  <span
                    className="text-xs font-extrabold px-2.5 py-0.5 rounded-full -mt-2 border"
                    style={{
                      background: 'var(--surface)',
                      borderColor: 'var(--surface-border)',
                      color: 'var(--ink)',
                    }}
                  >
                    {currentCustomer.name}
                  </span>

                  {/* Celebration coin popup */}
                  {coinPopup && (
                    <div
                      key={coinPopup.id}
                      className="pointer-events-none absolute -top-2 right-0 flex items-center gap-1 font-black text-xl font-display anim-coin-rise"
                      style={{ color: coinPopup.frenzy ? '#E85D88' : '#C68A00' }}
                    >
                      <CoinIcon className="w-6 h-6" />
                      <span>{coinPopup.text}</span>
                    </div>
                  )}

                  {/* Star burst particles on correct bake */}
                  {burstKey > 0 && isSolved && (
                    <div key={`burst-${burstKey}`} className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      {starBurstVectors.map((v, idx) => (
                        <span
                          key={idx}
                          className="absolute text-2xl anim-star-burst"
                          style={
                            {
                              '--tx': v.tx,
                              '--ty': v.ty,
                            } as React.CSSProperties
                          }
                        >
                          {v.emoji}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Speech Bubble */}
                <div
                  className="relative w-full max-w-lg rounded-3xl border-3 px-5 py-4 shadow-md"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--surface-border)',
                    color: 'var(--ink)',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold mb-1" style={{ color: 'var(--accent)' }}>
                        {DIFFICULTY_META[difficulty].label} · {currentTask.categoryLabel}
                      </div>
                      <p className="text-lg sm:text-xl font-extrabold font-display leading-snug">
                        {customerBubble
                          ? customerBubble
                          : currentTask.type === 'letter_recognition'
                            ? currentTask.subKind === 'hear_letter'
                              ? 'הַקְשִׁיבוּ לָאוֹת וּבִחְרוּ אֶת הָעוּגִיָּה!'
                              : currentTask.letterGroup === 'finals'
                                ? 'מְצָאוּ אֶת הָאוֹת הַסּוֹפִית!'
                                : 'בְּאֵיזוֹ אוֹת מַתְחִילָה הַתְּמוּנָה?'
                            : currentTask.type === 'spelling'
                              ? currentTask.clue
                              : currentTask.type === 'missing_letter'
                                ? 'השלימו את העוגייה החסרה!'
                                : 'בחרו את העוגייה הנכונה מהמגש:'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isVoiceActiveForLevel && (
                        <button
                          type="button"
                          onClick={handleSpeakCurrentOrder}
                          aria-label="הקריאו לי את ההזמנה"
                          className={`tactile-btn inline-flex flex-col items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-b-4 cursor-pointer shrink-0 ${
                            isSpeaking ? 'anim-speaking' : ''
                          }`}
                          style={{
                            background: 'var(--sky)',
                            borderColor: 'var(--sky-dark)',
                            color: '#103B54',
                          }}
                        >
                          <Volume2 className="w-5 h-5" />
                          <span className="text-[10px] font-black leading-none mt-0.5">הקריאו</span>
                        </button>
                      )}
                      <span className="text-4xl sm:text-5xl shrink-0 select-none" aria-hidden="true">
                        {currentTask.emoji}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Wooden Counter Lip & Baking Tray Workspace */}
            <div className="relative w-full">
              <div
                className="h-4 w-full rounded-t-2xl border-t-4 border-x-4"
                style={{ background: 'var(--counter-top)', borderColor: 'var(--counter-dark)' }}
              />
              <section
                className="w-full rounded-b-3xl border-4 border-t-2 px-4 sm:px-6 py-5 sm:py-6 shadow-lg"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--counter-dark)',
                }}
              >
                {difficulty === 'letters' && lettersViewMode === 'explore' ? (
                  <AlphabetExplorerBoard
                    letterGroup={letterGroup}
                    voiceEnabled={isVoiceActiveForLevel}
                    isSpeaking={isSpeaking}
                    speechOptions={speechOptions}
                  />
                ) : (
                  currentTask && (
                    <TaskBoard
                      task={currentTask}
                      tiles={tiles}
                      placedTileIds={placedTileIds}
                      meaningOptions={choiceOptions}
                      hintCost={hintCost}
                      hintUsed={hintUsed}
                      revealedHintMessage={revealedHintMessage}
                      feedbackBanner={feedbackBanner}
                      shakeKey={shakeKey}
                      isSolved={isSolved}
                      wrongChoice={wrongChoice}
                      voiceEnabled={isVoiceActiveForLevel}
                      showSyllablesHelper={progress.readingSettings.showSyllablesHelper}
                      isSpeaking={isSpeaking}
                      onSpeakWord={handleSpeakWord}
                      onSpeakCurrentOrder={handleSpeakCurrentOrder}
                      onPickSpellingTile={handlePickSpellingTile}
                      onRemoveSlot={handleRemoveSlot}
                      onClearSlots={handleClearSlots}
                      onSubmitSpelling={handleSubmitSpelling}
                      onPickChoice={handlePickChoice}
                      onRequestHint={handleRequestHint}
                    />
                  )
                )}
              </section>
            </div>
          </main>

          {/* Bottom counter trim */}
          <div
            className="h-3 w-full shrink-0"
            style={{ background: 'var(--counter-front)' }}
          />
        </div>
      )}

      {/* Achievement Toast */}
      {unlockedToastDef && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 px-5 py-3 rounded-3xl border-3 shadow-2xl anim-bake-pop"
          style={{
            background: '#FFF9DF',
            borderColor: unlockedToastDef.accent,
            color: '#4E342E',
          }}
          role="status"
          aria-live="polite"
        >
          <GoldenCookieMedal unlocked accent={unlockedToastDef.accent} className="w-10 h-10 shrink-0" />
          <div>
            <div className="text-xs font-extrabold" style={{ color: unlockedToastDef.accent }}>
              מדליית זהב חדשה!
            </div>
            <div className="text-sm font-black font-display">{unlockedToastDef.title}</div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && !shopOpen && !albumOpen && !parentOpen && (
        <PauseModal
          onResume={() => setGameState('playing')}
          onRestart={() => startGame(difficulty, mode, false, focusedPractice)}
          onOpenShop={() => setShopOpen(true)}
          onOpenParents={() => setParentOpen(true)}
          onGoHome={() => {
            setFocusedPractice(null);
            setGameState('title');
          }}
        />
      )}

      {/* End-of-Shift / Summary Modal */}
      {gameState === 'gameover' && mode !== 'duo' && summary && !shopOpen && !albumOpen && !parentOpen && (
        <SummaryModal
          summary={summary}
          onPlayAgain={() => startGame(difficulty, mode, false, focusedPractice)}
          onOpenShop={() => setShopOpen(true)}
          onGoHome={() => {
            setFocusedPractice(null);
            setGameState('title');
          }}
        />
      )}

      {/* 2-Player Duo Summary Modal */}
      {gameState === 'gameover' && mode === 'duo' && duoSummary && !shopOpen && !albumOpen && !parentOpen && (
        <DuoSummaryModal
          summary={duoSummary}
          onPlayAgain={() => startGame(difficulty, 'duo')}
          onGoHome={() => setGameState('title')}
        />
      )}

      {/* Shop Modal */}
      {shopOpen && (
        <ShopModal
          progress={progress}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectTheme={handleSelectTheme}
          onClose={() => setShopOpen(false)}
        />
      )}

      {/* Achievements Album Modal */}
      {albumOpen && (
        <AlbumModal
          progress={progress}
          onClose={() => setAlbumOpen(false)}
        />
      )}

      {/* Parent & Teacher Dashboard Modal */}
      {parentOpen && (
        <ParentDashboardModal
          progress={progress}
          wordBank={WORD_BANK}
          unlocked={parentGateUnlocked}
          onUnlock={() => setParentGateUnlocked(true)}
          onUpdateReadingSettings={handleUpdateReadingSettings}
          onStartFocusedPractice={handleStartFocusedPractice}
          onResetLearningStats={handleResetLearningStats}
          onClose={() => setParentOpen(false)}
        />
      )}
    </div>
  );
}

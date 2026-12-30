import type {
  AchievementDef,
  CustomerDef,
  Difficulty,
  GameMode,
  PersistentProgress,
  ThemeDef,
  ThemeId,
  UpgradeDef,
  UpgradeId,
  WordTask,
} from './types';
import { shuffleArray } from './hebrew';
import { buildLetterTaskQueue } from '../data/letterBank';
import {
  DEFAULT_READING_SETTINGS,
  createEmptyLearningStats,
  sanitizeLearningStats,
  sanitizeReadingSettings,
} from './analytics';

export const STORAGE_KEY = 'word_bakery_progress_v1';
export const SPEED_SHIFT_SECONDS = 120;
export const FRENZY_THRESHOLD = 5;
export const FRENZY_BONUS_COINS = 25;
export const DUO_TOTAL_ROUNDS = 5;
export const DUO_WIN_COINS = 20;

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; grades: string; emoji: string; description: string; baseCoins: number; basePoints: number }
> = {
  letters: {
    label: 'אותיות',
    grades: 'גן–א׳',
    emoji: 'אב',
    description: 'שיום, אות פותחת ולוח אלף-בית',
    baseCoins: 8,
    basePoints: 80,
  },
  easy: {
    label: 'רמה קלה',
    grades: "א'–ב'",
    emoji: '🧁',
    description: 'איות קצר, אותיות פותחות וחרוזים',
    baseCoins: 10,
    basePoints: 100,
  },
  medium: {
    label: 'רמה בינונית',
    grades: "ג'–ד'",
    emoji: '🥐',
    description: 'אותיות מבלבלות, הפכים, נרדפות ורבים',
    baseCoins: 15,
    basePoints: 150,
  },
  hard: {
    label: 'רמה מאתגרת',
    grades: "ה'–ו'",
    emoji: '🎂',
    description: 'שורשים, חלקי דיבר, זמנים והומופונים',
    baseCoins: 22,
    basePoints: 220,
  },
};

export function isVoiceDifficulty(difficulty: Difficulty): boolean {
  return difficulty === 'letters' || difficulty === 'easy';
}

export const CUSTOMERS: CustomerDef[] = [
  {
    id: 'bear_chef',
    name: 'דובי שף',
    role: 'מבקר עוגיות ראשי',
    happyQuotes: [
      'יאמי! האיות הכי טעים בעיר!',
      'וואו, אפייה ברמה של כוכבים!',
      'מממ... ריח של מילה מושלמת!',
    ],
    encouragingQuotes: [
      'כמעט! גם שפים מנסים שוב.',
      'אל דאגה, הבצק סלחני!',
    ],
  },
  {
    id: 'robot',
    name: 'רובוט רעב',
    role: 'טועם ברגים מתוקים',
    happyQuotes: [
      'ביפ-בופ! רמת הטעימות: מאה אחוז!',
      'מערכות השמחה פועלות במלוא הכוח!',
      'עוגייה משודרגת! תודה רבה!',
    ],
    encouragingQuotes: [
      'ננסה עוד לחיצה, אני מאמין בך!',
      'ביפ-בוינג! הנה רמז קטן שיעזור.',
    ],
  },
  {
    id: 'astronaut',
    name: 'נועה החללית',
    role: 'אסטרונאוטית מתוקה',
    happyQuotes: [
      'טעים עד הירח ובחזרה!',
      'שיגור מושלם של עוגיית מילה!',
      'מילה שזורחת כמו כוכב!',
    ],
    encouragingQuotes: [
      'עוד תיקון קטן ונמריא יחד!',
      'בכוח הכבידה הזה נצליח בטוח!',
    ],
  },
  {
    id: 'dino',
    name: 'דינו המתוק',
    role: 'אוהב עוגיות ענק',
    happyQuotes: [
      'ררר-יאמי! פריך ומדויק!',
      'העוגייה הכי גדולה בממלכת המילים!',
      'נתתי ביס ונמסתי משמחה!',
    ],
    encouragingQuotes: [
      'טעויות עוזרות לגדול כמו דינוזאור!',
      'נסו עוד פעם, אתם תותחים!',
    ],
  },
  {
    id: 'cat',
    name: 'חתולי מנומנם',
    role: 'גרגרן של עוגיות חמאה',
    happyQuotes: [
      'מיאו... ממש מושלם להתעוררות!',
      'מגרגר מאושר! איזו מילה נהדרת!',
      'אפייה חמימה ונעימה כמו שמש!',
    ],
    encouragingQuotes: [
      'מתיחה קלה וננסה שוב בשקט.',
      'אפשר לבקש רמז קטן ולגרגר בכיף!',
    ],
  },
  {
    id: 'owl',
    name: 'ינשוף חכם',
    role: 'פרופסור לשפה העברית',
    happyQuotes: [
      'הואו! איזה אוצר מילים מרשים!',
      'מדויק, תקני וטעים להפליא!',
      'דוקטורט של ממש בעוגיות עברית!',
    ],
    encouragingQuotes: [
      'גם חכמים בודקים שוב לפני הגשה.',
      'קראו את הרמז לאט — אתם ממש קרובים!',
    ],
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'turbo_oven',
    name: 'תנור טורבו',
    description: 'מוסיף בונוס של +5 מטבעות בכל הזמנה נכונה (לכל רמה).',
    cost: 40,
    maxLevel: 3,
    costStep: 50,
  },
  {
    id: 'tip_jar',
    name: 'קופת טיפים',
    description: 'מעלה את בונוס הטיפים מרצף תשובות נכונות (+4 מטבעות לכל רמה).',
    cost: 55,
    maxLevel: 3,
    costStep: 65,
  },
  {
    id: 'helper_robot',
    name: 'עוזר רובוטי',
    description: 'מעניק רמזים חינם בכל תור במקום עלות מטבעות!',
    cost: 60,
    maxLevel: 1,
    costStep: 0,
  },
];

export const THEMES: ThemeDef[] = [
  {
    id: 'rustic',
    name: 'מאפייה כפרית חמה',
    description: 'קרם, ורוד פסטל, צהוב חמאה וחום שוקולד.',
    cost: 0,
    isDark: false,
    swatches: ['#FFF8EC', '#F48FB1', '#4E342E'],
  },
  {
    id: 'space',
    name: 'קונדיטוריית חלל',
    description: 'שמי כוכבים, כסף ירח, תכלת נאבולה ורוד מתוק.',
    cost: 70,
    isDark: true,
    swatches: ['#1F2442', '#80DEEA', '#F48FB1'],
  },
  {
    id: 'forest',
    name: 'מאפיית יער קסום',
    description: 'עלי מרווה, דבש חמים, פירות יער ועץ אלון.',
    cost: 80,
    isDark: false,
    swatches: ['#EDF6EE', '#FFD54F', '#E57373'],
  },
  {
    id: 'gelato',
    name: 'מאפיית גלידות קיץ',
    description: 'תכלת ים, וניל, פיסטוק ותות-אפרסק מרענן.',
    cost: 90,
    isDark: false,
    swatches: ['#EBF7FF', '#A5D6A7', '#FFAB91'],
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_bake',
    title: 'עוגייה ראשונה',
    description: 'הגישו בהצלחה את עוגיית המילה הראשונה שלכם.',
    target: 1,
    kind: 'total_correct',
    accent: '#F59E0B',
  },
  {
    id: 'baker_10',
    title: 'אופים 10 מילים',
    description: 'פתרו 10 הזמנות נכונות במאפייה.',
    target: 10,
    kind: 'total_correct',
    accent: '#EC4899',
  },
  {
    id: 'combo_5',
    title: 'רצף של 5',
    description: 'הגיעו לרצף של 5 תשובות נכונות ברציפות.',
    target: 5,
    kind: 'best_combo',
    accent: '#F97316',
  },
  {
    id: 'confusing_master',
    title: 'מומחה אותיות מבלבלות',
    description: 'פתרו 5 שאלות של אותיות מבלבלות או הומופונים.',
    target: 5,
    kind: 'confusing_master',
    accent: '#0EA5E9',
  },
  {
    id: 'spelling_star',
    title: 'אלופי האיות',
    description: 'הרכיבו נכון 8 עוגיות איות.',
    target: 8,
    kind: 'spelling_master',
    accent: '#8B5CF6',
  },
  {
    id: 'frenzy_baker',
    title: 'טירוף מאפייה',
    description: 'הפעילו את מד טירוף המאפייה בפעם הראשונה.',
    target: 1,
    kind: 'frenzy_triggered',
    accent: '#EF4444',
  },
  {
    id: 'shop_collector',
    title: 'אספן המאפייה',
    description: 'רכשו שדרוג או עיצוב ראשון בחנות המאפייה.',
    target: 1,
    kind: 'shop_spend',
    accent: '#10B981',
  },
  {
    id: 'master_chef',
    title: 'שף על',
    description: 'הגיעו ל-30 מילים נכונות או פתרו 8 ברמה מאתגרת.',
    target: 8,
    kind: 'hard_correct',
    accent: '#D97706',
  },
];

export const DEFAULT_PROGRESS: PersistentProgress = {
  coins: 20,
  highScores: { letters: 0, easy: 0, medium: 0, hard: 0 },
  bestCombo: 0,
  totalCorrect: 0,
  spellingCorrect: 0,
  confusingCorrect: 0,
  hardCorrect: 0,
  frenzyCount: 0,
  purchasesCount: 0,
  upgrades: {
    turbo_oven: 0,
    tip_jar: 0,
    helper_robot: 0,
  },
  unlockedThemes: ['rustic'],
  activeTheme: 'rustic',
  unlockedAchievements: [],
  lastDifficulty: 'easy',
  lastMode: 'relaxed',
  muted: false,
  readingSettings: { ...DEFAULT_READING_SETTINGS },
  learningStats: createEmptyLearningStats(),
};

export function sanitizeProgress(raw: unknown): PersistentProgress {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PROGRESS,
      highScores: { ...DEFAULT_PROGRESS.highScores },
      upgrades: { ...DEFAULT_PROGRESS.upgrades },
      unlockedThemes: [...DEFAULT_PROGRESS.unlockedThemes],
      unlockedAchievements: [],
      readingSettings: { ...DEFAULT_READING_SETTINGS },
      learningStats: createEmptyLearningStats(),
    };
  }
  const obj = raw as Partial<PersistentProgress>;
  const validDiff = (d: unknown): d is Difficulty =>
    d === 'letters' || d === 'easy' || d === 'medium' || d === 'hard';
  const validMode = (m: unknown): m is GameMode => m === 'relaxed' || m === 'speed' || m === 'duo';
  const validTheme = (t: unknown): t is ThemeId =>
    t === 'rustic' || t === 'space' || t === 'forest' || t === 'gelato';

  const unlockedThemes = Array.isArray(obj.unlockedThemes)
    ? Array.from(new Set<ThemeId>(['rustic', ...obj.unlockedThemes.filter(validTheme)]))
    : ['rustic' as ThemeId];

  const activeTheme: ThemeId =
    validTheme(obj.activeTheme) && unlockedThemes.includes(obj.activeTheme)
      ? obj.activeTheme
      : 'rustic';

  const safeNum = (v: unknown, fallback = 0): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;

  return {
    coins: safeNum(obj.coins, DEFAULT_PROGRESS.coins),
    highScores: {
      letters: safeNum(obj.highScores?.letters, 0),
      easy: safeNum(obj.highScores?.easy, 0),
      medium: safeNum(obj.highScores?.medium, 0),
      hard: safeNum(obj.highScores?.hard, 0),
    },
    bestCombo: safeNum(obj.bestCombo, 0),
    totalCorrect: safeNum(obj.totalCorrect, 0),
    spellingCorrect: safeNum(obj.spellingCorrect, 0),
    confusingCorrect: safeNum(obj.confusingCorrect, 0),
    hardCorrect: safeNum(obj.hardCorrect, 0),
    frenzyCount: safeNum(obj.frenzyCount, 0),
    purchasesCount: safeNum(obj.purchasesCount, 0),
    upgrades: {
      turbo_oven: Math.min(3, safeNum(obj.upgrades?.turbo_oven, 0)),
      tip_jar: Math.min(3, safeNum(obj.upgrades?.tip_jar, 0)),
      helper_robot: Math.min(1, safeNum(obj.upgrades?.helper_robot, 0)),
    },
    unlockedThemes,
    activeTheme,
    unlockedAchievements: Array.isArray(obj.unlockedAchievements)
      ? Array.from(new Set(obj.unlockedAchievements.filter((id): id is string => typeof id === 'string')))
      : [],
    lastDifficulty: validDiff(obj.lastDifficulty) ? obj.lastDifficulty : 'easy',
    lastMode: validMode(obj.lastMode) ? obj.lastMode : 'relaxed',
    muted: Boolean(obj.muted),
    readingSettings: sanitizeReadingSettings(obj.readingSettings),
    learningStats: sanitizeLearningStats(obj.learningStats),
  };
}

export function loadProgress(): PersistentProgress {
  if (typeof window === 'undefined') return sanitizeProgress(null);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizeProgress(null);
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return sanitizeProgress(null);
  }
}

export function saveProgress(progress: PersistentProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota/storage errors in private contexts
  }
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export function getDuoWinner(p1Score: number, p2Score: number): 'p1' | 'p2' | 'tie' {
  if (p1Score > p2Score) return 'p1';
  if (p2Score > p1Score) return 'p2';
  return 'tie';
}

export function getUpgradeCost(upgradeId: UpgradeId, currentLevel: number): number {
  const def = UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return 9999;
  return def.cost + def.costStep * currentLevel;
}

export function getHintCost(progress: PersistentProgress): number {
  return progress.upgrades.helper_robot > 0 ? 0 : 5;
}

export interface RewardCalculation {
  pointsEarned: number;
  coinsEarned: number;
  multiplier: number;
  frenzyBonusCoins: number;
  triggeredFrenzy: boolean;
  nextFrenzyMeter: number;
}

/**
 * Pure reward calculation for a solved bakery order.
 */
export function calculateOrderReward(params: {
  difficulty: Difficulty;
  newCombo: number;
  prevFrenzyMeter: number;
  upgrades: Record<UpgradeId, number>;
  usedHint: boolean;
}): RewardCalculation {
  const meta = DIFFICULTY_META[params.difficulty];
  const multiplier = getComboMultiplier(params.newCombo);

  const turboBonus = params.upgrades.turbo_oven * 5;
  const tipBonus = params.newCombo >= 2 ? params.upgrades.tip_jar * 4 : 0;

  let nextFrenzyMeter = params.prevFrenzyMeter + 1;
  let triggeredFrenzy = false;
  let frenzyBonusCoins = 0;
  if (nextFrenzyMeter >= FRENZY_THRESHOLD) {
    triggeredFrenzy = true;
    frenzyBonusCoins = FRENZY_BONUS_COINS;
    nextFrenzyMeter = 0;
  }

  const baseScore = meta.basePoints * multiplier;
  const hintScoreFactor = params.usedHint ? 0.85 : 1;
  const pointsEarned = Math.round(baseScore * hintScoreFactor);
  const coinsEarned = meta.baseCoins + turboBonus + tipBonus + (multiplier - 1) * 4 + frenzyBonusCoins;

  return {
    pointsEarned,
    coinsEarned,
    multiplier,
    frenzyBonusCoins,
    triggeredFrenzy,
    nextFrenzyMeter,
  };
}

export function getAchievementProgressValue(
  achievement: AchievementDef,
  progress: PersistentProgress,
): number {
  switch (achievement.kind) {
    case 'total_correct':
      return progress.totalCorrect;
    case 'best_combo':
      return progress.bestCombo;
    case 'confusing_master':
      return progress.confusingCorrect;
    case 'hard_correct':
      return Math.max(progress.hardCorrect, progress.totalCorrect >= 30 ? achievement.target : 0);
    case 'frenzy_triggered':
      return progress.frenzyCount;
    case 'shop_spend':
      return progress.purchasesCount;
    case 'spelling_master':
      return progress.spellingCorrect;
    case 'speed_score':
      return Math.max(
        progress.highScores.letters,
        progress.highScores.easy,
        progress.highScores.medium,
        progress.highScores.hard,
      );
  }
}

export function evaluateAchievements(progress: PersistentProgress): string[] {
  const newlyUnlocked: string[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (progress.unlockedAchievements.includes(ach.id)) continue;
    const value = getAchievementProgressValue(ach, progress);
    if (value >= ach.target) {
      newlyUnlocked.push(ach.id);
    }
  }
  return newlyUnlocked;
}

export function purchaseUpgrade(
  progress: PersistentProgress,
  upgradeId: UpgradeId,
): { ok: boolean; progress: PersistentProgress } {
  const def = UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, progress };
  const currentLevel = progress.upgrades[upgradeId];
  if (currentLevel >= def.maxLevel) return { ok: false, progress };
  const cost = getUpgradeCost(upgradeId, currentLevel);
  if (progress.coins < cost) return { ok: false, progress };

  const updated: PersistentProgress = {
    ...progress,
    coins: progress.coins - cost,
    purchasesCount: progress.purchasesCount + 1,
    upgrades: {
      ...progress.upgrades,
      [upgradeId]: currentLevel + 1,
    },
  };
  const unlocked = evaluateAchievements(updated);
  if (unlocked.length > 0) {
    updated.unlockedAchievements = [...updated.unlockedAchievements, ...unlocked];
  }
  return { ok: true, progress: updated };
}

export function purchaseOrSelectTheme(
  progress: PersistentProgress,
  themeId: ThemeId,
): { ok: boolean; progress: PersistentProgress } {
  const def = THEMES.find((t) => t.id === themeId);
  if (!def) return { ok: false, progress };

  if (progress.unlockedThemes.includes(themeId)) {
    return {
      ok: true,
      progress: { ...progress, activeTheme: themeId },
    };
  }

  if (progress.coins < def.cost) return { ok: false, progress };

  const updated: PersistentProgress = {
    ...progress,
    coins: progress.coins - def.cost,
    purchasesCount: progress.purchasesCount + 1,
    unlockedThemes: [...progress.unlockedThemes, themeId],
    activeTheme: themeId,
  };
  const unlocked = evaluateAchievements(updated);
  if (unlocked.length > 0) {
    updated.unlockedAchievements = [...updated.unlockedAchievements, ...unlocked];
  }
  return { ok: true, progress: updated };
}

/**
 * Build a balanced shuffled queue for a difficulty so the 3 task types rotate
 * briskly (never repeating the same task type 3 times in a row).
 */
export function buildBalancedTaskQueue(
  bank: readonly WordTask[],
  difficulty: Difficulty,
  rng: () => number = Math.random,
): WordTask[] {
  if (difficulty === 'letters') {
    return buildLetterTaskQueue('regular', rng);
  }
  const filtered = bank.filter((t) => t.difficulty === difficulty);
  const spelling = shuffleArray(filtered.filter((t) => t.type === 'spelling'), rng);
  const missing = shuffleArray(filtered.filter((t) => t.type === 'missing_letter'), rng);
  const meaning = shuffleArray(filtered.filter((t) => t.type === 'meaning'), rng);

  const queue: WordTask[] = [];
  const maxLen = Math.max(spelling.length, missing.length, meaning.length);
  for (let i = 0; i < maxLen; i++) {
    const round: WordTask[] = [];
    if (spelling[i]) round.push(spelling[i]);
    if (missing[i]) round.push(missing[i]);
    if (meaning[i]) round.push(meaning[i]);
    queue.push(...shuffleArray(round, rng));
  }
  return queue;
}

export function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export type Difficulty = 'letters' | 'easy' | 'medium' | 'hard';

export type LetterSetGroup = 'regular' | 'finals';

export type LetterSubKind = 'hear_letter' | 'first_letter';

export type GameMode = 'relaxed' | 'speed' | 'duo';

export type TaskType = 'spelling' | 'missing_letter' | 'meaning' | 'letter_recognition';

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type ThemeId = 'rustic' | 'space' | 'forest' | 'gelato';

export type UpgradeId = 'turbo_oven' | 'tip_jar' | 'helper_robot';

export type CustomerId =
  | 'bear_chef'
  | 'robot'
  | 'astronaut'
  | 'dino'
  | 'cat'
  | 'owl';

export type CustomerMood = 'waiting' | 'happy' | 'encouraging';

export interface SpellingTask {
  id: string;
  difficulty: Difficulty;
  type: 'spelling';
  word: string;
  /** Optional vocalized syllable chunks for early-reader support (grades א'–ב'). */
  syllables?: string[];
  emoji: string;
  clue: string;
  hintText: string;
  distractors: string[];
  categoryLabel: string;
}

export interface MissingLetterTask {
  id: string;
  difficulty: Difficulty;
  type: 'missing_letter';
  /** Full word for standard letter blank, or full filled phrase for homophone context. */
  answer: string;
  /** Prompt displayed above the cookie choices (e.g., "בחרו את האות החסרה" or a sentence). */
  prompt: string;
  /** Optional prefix before the blank (for single-word mode). */
  before?: string;
  /** Optional suffix after the blank (for single-word mode). */
  after?: string;
  /** Full completed word/sentence shown after solving. */
  completedDisplay: string;
  emoji: string;
  options: [string, string, string];
  hintText: string;
  /** Marks confusing-letter / homophone items for achievement tracking. */
  isConfusingPair?: boolean;
  /** Short category text shown cleanly above prompt. */
  categoryLabel: string;
}

export interface MeaningTask {
  id: string;
  difficulty: Difficulty;
  type: 'meaning';
  prompt: string;
  /** Highlighted target word inside the order bubble (e.g., "שמח" or "כ.ת.ב"). */
  targetHighlight: string;
  emoji: string;
  options: [string, string, string, string];
  answer: string;
  hintText: string;
  categoryLabel: string;
}

export interface LetterInfo {
  letter: string;
  group: LetterSetGroup;
  nameVocalized: string;
  namePlain: string;
  exampleWord: string;
  exampleEmoji: string;
  /** Corresponding regular Hebrew letter when group === 'finals'. */
  regularPair?: string;
  tip: string;
}

export interface LetterRecognitionTask {
  id: string;
  difficulty: 'letters';
  type: 'letter_recognition';
  subKind: LetterSubKind;
  letterGroup: LetterSetGroup;
  answer: string;
  letterName: string;
  exampleWord: string;
  emoji: string;
  options: [string, string, string];
  hintText: string;
  categoryLabel: string;
  regularPair?: string;
}

export type WordTask =
  | SpellingTask
  | MissingLetterTask
  | MeaningTask
  | LetterRecognitionTask;

export interface SpellingTile {
  id: string;
  letter: string;
  used: boolean;
}

export type SpeechRate = 'slow' | 'normal';

export interface ReadingSettings {
  voiceEnabled: boolean;
  autoReadOrders: boolean;
  readLettersOnTap: boolean;
  speechRate: SpeechRate;
  showSyllablesHelper: boolean;
  preferredVoiceURI: string;
  useNiqqudForTts: boolean;
}

export type MasteryLevel = 'unpracticed' | 'needs_practice' | 'progressing' | 'mastered';

export interface LetterStat {
  attempts: number;
  correct: number;
  errors: number;
  confusedWith: Record<string, number>;
  lastSeenAt: string;
}

export interface WordStat {
  attempts: number;
  correct: number;
  errors: number;
  lastMistakeAt?: string;
}

export interface TaskTypeStat {
  attempts: number;
  correct: number;
}

export interface LearningSessionRecord {
  date: string;
  difficulty: Difficulty;
  mode: GameMode;
  solved: number;
  attempts: number;
  focusedLetters?: string[];
}

export interface LearningStats {
  letters: Record<string, LetterStat>;
  words: Record<string, WordStat>;
  taskTypes: Record<TaskType, TaskTypeStat>;
  sessions: LearningSessionRecord[];
  finalLetterErrors: number;
}

export interface FocusedPracticeConfig {
  letters: string[];
  wordIds?: string[];
  label?: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  maxLevel: number;
  costStep: number;
}

export interface ThemeDef {
  id: ThemeId;
  name: string;
  description: string;
  cost: number;
  isDark: boolean;
  swatches: [string, string, string];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  kind:
    | 'total_correct'
    | 'best_combo'
    | 'confusing_master'
    | 'hard_correct'
    | 'speed_score'
    | 'shop_spend'
    | 'frenzy_triggered'
    | 'spelling_master';
  accent: string;
}

export interface CustomerDef {
  id: CustomerId;
  name: string;
  role: string;
  happyQuotes: string[];
  encouragingQuotes: string[];
}

export interface PersistentProgress {
  coins: number;
  highScores: Record<Difficulty, number>;
  bestCombo: number;
  totalCorrect: number;
  spellingCorrect: number;
  confusingCorrect: number;
  hardCorrect: number;
  frenzyCount: number;
  purchasesCount: number;
  upgrades: Record<UpgradeId, number>;
  unlockedThemes: ThemeId[];
  activeTheme: ThemeId;
  unlockedAchievements: string[];
  lastDifficulty: Difficulty;
  lastMode: GameMode;
  muted: boolean;
  readingSettings: ReadingSettings;
  learningStats: LearningStats;
}

export interface RoundSummary {
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  wordsSolved: number;
  coinsEarned: number;
  bestCombo: number;
  accuracyPercent: number;
  newlyUnlockedAchievements: string[];
}

export interface DuoSummary {
  difficulty: Difficulty;
  totalRounds: number;
  p1Score: number;
  p2Score: number;
  winner: 'p1' | 'p2' | 'tie';
  coinsBonus: number;
}

export interface EvaluationFeedback {
  ok: boolean;
  reason?: 'incomplete' | 'final_letter' | 'wrong';
  hint?: string;
  mismatchIndex?: number;
}

import { buildLetterTaskQueue } from '../data/letterBank';
import {
  HEBREW_ALPHABET,
  isFinalLetter,
  shuffleArray,
  splitHebrewWord,
  stripNiqqud,
} from './hebrew';
import type {
  Difficulty,
  EvaluationFeedback,
  FocusedPracticeConfig,
  LearningSessionRecord,
  LearningStats,
  LetterStat,
  MasteryLevel,
  PersistentProgress,
  ReadingSettings,
  TaskType,
  WordStat,
  WordTask,
} from './types';

export const ALL_HEBREW_LETTERS_WITH_FINALS = [
  ...HEBREW_ALPHABET,
  'ך',
  'ם',
  'ן',
  'ף',
  'ץ',
] as const;

export const MAX_SAVED_SESSIONS = 30;

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  voiceEnabled: true,
  autoReadOrders: true,
  readLettersOnTap: true,
  speechRate: 'slow',
  showSyllablesHelper: true,
  preferredVoiceURI: '',
  useNiqqudForTts: false,
};

export function createEmptyLearningStats(): LearningStats {
  return {
    letters: {},
    words: {},
    taskTypes: {
      spelling: { attempts: 0, correct: 0 },
      missing_letter: { attempts: 0, correct: 0 },
      meaning: { attempts: 0, correct: 0 },
      letter_recognition: { attempts: 0, correct: 0 },
    },
    sessions: [],
    finalLetterErrors: 0,
  };
}

export function sanitizeReadingSettings(raw: unknown): ReadingSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_READING_SETTINGS };
  }
  const obj = raw as Partial<ReadingSettings>;
  return {
    voiceEnabled: typeof obj.voiceEnabled === 'boolean' ? obj.voiceEnabled : DEFAULT_READING_SETTINGS.voiceEnabled,
    autoReadOrders: typeof obj.autoReadOrders === 'boolean' ? obj.autoReadOrders : DEFAULT_READING_SETTINGS.autoReadOrders,
    readLettersOnTap:
      typeof obj.readLettersOnTap === 'boolean' ? obj.readLettersOnTap : DEFAULT_READING_SETTINGS.readLettersOnTap,
    speechRate: obj.speechRate === 'normal' || obj.speechRate === 'slow' ? obj.speechRate : DEFAULT_READING_SETTINGS.speechRate,
    showSyllablesHelper:
      typeof obj.showSyllablesHelper === 'boolean'
        ? obj.showSyllablesHelper
        : DEFAULT_READING_SETTINGS.showSyllablesHelper,
    preferredVoiceURI: typeof obj.preferredVoiceURI === 'string' ? obj.preferredVoiceURI : '',
    useNiqqudForTts:
      typeof obj.useNiqqudForTts === 'boolean'
        ? obj.useNiqqudForTts
        : DEFAULT_READING_SETTINGS.useNiqqudForTts,
  };
}

export function sanitizeLearningStats(raw: unknown): LearningStats {
  const empty = createEmptyLearningStats();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Partial<LearningStats>;

  const safeNum = (v: unknown): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  const letters: Record<string, LetterStat> = {};
  if (obj.letters && typeof obj.letters === 'object') {
    for (const [key, val] of Object.entries(obj.letters)) {
      const normalized = stripNiqqud(key);
      if (normalized.length !== 1 || !val || typeof val !== 'object') continue;
      const lv = val as Partial<LetterStat>;
      const confusedWith: Record<string, number> = {};
      if (lv.confusedWith && typeof lv.confusedWith === 'object') {
        for (const [ck, cv] of Object.entries(lv.confusedWith)) {
          const nc = stripNiqqud(ck);
          if (nc.length === 1 && safeNum(cv) > 0) {
            confusedWith[nc] = safeNum(cv);
          }
        }
      }
      letters[normalized] = {
        attempts: safeNum(lv.attempts),
        correct: safeNum(lv.correct),
        errors: safeNum(lv.errors),
        confusedWith,
        lastSeenAt: typeof lv.lastSeenAt === 'string' ? lv.lastSeenAt : '',
      };
    }
  }

  const words: Record<string, WordStat> = {};
  if (obj.words && typeof obj.words === 'object') {
    for (const [id, val] of Object.entries(obj.words)) {
      if (!val || typeof val !== 'object') continue;
      const wv = val as Partial<WordStat>;
      words[id] = {
        attempts: safeNum(wv.attempts),
        correct: safeNum(wv.correct),
        errors: safeNum(wv.errors),
        lastMistakeAt: typeof wv.lastMistakeAt === 'string' ? wv.lastMistakeAt : undefined,
      };
    }
  }

  const taskTypes: Record<TaskType, { attempts: number; correct: number }> = {
    spelling: {
      attempts: safeNum(obj.taskTypes?.spelling?.attempts),
      correct: safeNum(obj.taskTypes?.spelling?.correct),
    },
    missing_letter: {
      attempts: safeNum(obj.taskTypes?.missing_letter?.attempts),
      correct: safeNum(obj.taskTypes?.missing_letter?.correct),
    },
    meaning: {
      attempts: safeNum(obj.taskTypes?.meaning?.attempts),
      correct: safeNum(obj.taskTypes?.meaning?.correct),
    },
    letter_recognition: {
      attempts: safeNum(obj.taskTypes?.letter_recognition?.attempts),
      correct: safeNum(obj.taskTypes?.letter_recognition?.correct),
    },
  };

  const sessions: LearningSessionRecord[] = Array.isArray(obj.sessions)
    ? obj.sessions
        .filter((s): s is LearningSessionRecord => Boolean(s && typeof s === 'object' && typeof s.date === 'string'))
        .slice(0, MAX_SAVED_SESSIONS)
    : [];

  return {
    letters,
    words,
    taskTypes,
    sessions,
    finalLetterErrors: safeNum(obj.finalLetterErrors),
  };
}

function getOrInitLetter(map: Record<string, LetterStat>, letter: string): LetterStat {
  const existing = map[letter];
  if (existing) {
    return {
      ...existing,
      confusedWith: { ...existing.confusedWith },
    };
  }
  return {
    attempts: 0,
    correct: 0,
    errors: 0,
    confusedWith: {},
    lastSeenAt: '',
  };
}

function getOrInitWord(map: Record<string, WordStat>, wordId: string): WordStat {
  const existing = map[wordId];
  return existing ? { ...existing } : { attempts: 0, correct: 0, errors: 0 };
}

/** Return unique unvocalized Hebrew letters exercised by a given task. */
export function getTaskRelatedLetters(task: WordTask): string[] {
  if (task.type === 'letter_recognition') {
    return [stripNiqqud(task.answer)];
  }
  if (task.type === 'spelling') {
    return Array.from(new Set(splitHebrewWord(task.word)));
  }
  if (task.type === 'missing_letter') {
    const answerLetters = splitHebrewWord(task.answer);
    if (answerLetters.length === 1) {
      return answerLetters;
    }
    return Array.from(new Set(splitHebrewWord(task.completedDisplay)));
  }
  return Array.from(new Set(splitHebrewWord(task.answer)));
}

/** Record an outcome (correct or gentle mistake) for a spelling task. */
export function recordSpellingOutcome(
  stats: LearningStats,
  task: WordTask,
  isCorrect: boolean,
  feedback: EvaluationFeedback,
  chosenLetters: readonly string[],
  nowIso: string = new Date().toISOString(),
): LearningStats {
  if (task.type !== 'spelling') return stats;

  const targetLetters = splitHebrewWord(task.word);
  const nextLetters: Record<string, LetterStat> = { ...stats.letters };
  const nextWords: Record<string, WordStat> = { ...stats.words };
  const wordStat = getOrInitWord(nextWords, task.id);
  wordStat.attempts += 1;

  let finalLetterErrors = stats.finalLetterErrors;

  if (isCorrect) {
    wordStat.correct += 1;
    for (const ch of new Set(targetLetters)) {
      const ls = getOrInitLetter(nextLetters, ch);
      ls.attempts += 1;
      ls.correct += 1;
      ls.lastSeenAt = nowIso;
      nextLetters[ch] = ls;
    }
  } else {
    wordStat.errors += 1;
    wordStat.lastMistakeAt = nowIso;
    const mismatchIdx = feedback.mismatchIndex;
    if (typeof mismatchIdx === 'number' && mismatchIdx >= 0 && mismatchIdx < targetLetters.length) {
      const expected = targetLetters[mismatchIdx];
      const chosen = stripNiqqud(chosenLetters[mismatchIdx] ?? '');
      const ls = getOrInitLetter(nextLetters, expected);
      ls.attempts += 1;
      ls.errors += 1;
      ls.lastSeenAt = nowIso;
      if (chosen && chosen.length === 1 && chosen !== expected) {
        ls.confusedWith[chosen] = (ls.confusedWith[chosen] ?? 0) + 1;
      }
      nextLetters[expected] = ls;
      if (feedback.reason === 'final_letter' || isFinalLetter(expected)) {
        finalLetterErrors += 1;
      }
    }
  }

  nextWords[task.id] = wordStat;

  return {
    ...stats,
    letters: nextLetters,
    words: nextWords,
    taskTypes: {
      ...stats.taskTypes,
      spelling: {
        attempts: stats.taskTypes.spelling.attempts + 1,
        correct: stats.taskTypes.spelling.correct + (isCorrect ? 1 : 0),
      },
    },
    finalLetterErrors,
  };
}

/** Record an outcome for a missing-letter or meaning choice task. */
export function recordChoiceOutcome(
  stats: LearningStats,
  task: WordTask,
  isCorrect: boolean,
  chosenOption?: string,
  nowIso: string = new Date().toISOString(),
): LearningStats {
  if (task.type === 'spelling') return stats;

  const nextLetters: Record<string, LetterStat> = { ...stats.letters };
  const nextWords: Record<string, WordStat> = { ...stats.words };
  const wordStat = getOrInitWord(nextWords, task.id);
  wordStat.attempts += 1;
  let finalLetterErrors = stats.finalLetterErrors;

  if (isCorrect) {
    wordStat.correct += 1;
  } else {
    wordStat.errors += 1;
    wordStat.lastMistakeAt = nowIso;
  }
  nextWords[task.id] = wordStat;

  if (task.type === 'missing_letter' || task.type === 'letter_recognition') {
    const answerBase = stripNiqqud(task.answer);
    const chosenBase = stripNiqqud(chosenOption ?? '');
    if (answerBase.length === 1) {
      const ls = getOrInitLetter(nextLetters, answerBase);
      ls.attempts += 1;
      ls.lastSeenAt = nowIso;
      if (isCorrect) {
        ls.correct += 1;
      } else {
        ls.errors += 1;
        if (chosenBase.length === 1 && chosenBase !== answerBase) {
          ls.confusedWith[chosenBase] = (ls.confusedWith[chosenBase] ?? 0) + 1;
        }
        if (isFinalLetter(answerBase)) {
          finalLetterErrors += 1;
        }
      }
      nextLetters[answerBase] = ls;
    }
  } else if (task.type === 'meaning' && !isCorrect) {
    // Softly note the word answer's letters for reading insights without over-penalizing meaning mistakes
    const first = splitHebrewWord(task.answer)[0];
    if (first) {
      const ls = getOrInitLetter(nextLetters, first);
      ls.lastSeenAt = nowIso;
      nextLetters[first] = ls;
    }
  }

  return {
    ...stats,
    letters: nextLetters,
    words: nextWords,
    taskTypes: {
      ...stats.taskTypes,
      [task.type]: {
        attempts: stats.taskTypes[task.type].attempts + 1,
        correct: stats.taskTypes[task.type].correct + (isCorrect ? 1 : 0),
      },
    },
    finalLetterErrors,
  };
}

export function recordSessionSummary(
  stats: LearningStats,
  record: LearningSessionRecord,
): LearningStats {
  return {
    ...stats,
    sessions: [record, ...stats.sessions].slice(0, MAX_SAVED_SESSIONS),
  };
}

export function getAccuracyPercent(correct: number, attempts: number): number {
  if (attempts <= 0) return 0;
  return Math.round((correct / attempts) * 100);
}

/**
 * Classify mastery level per letter so parents see calm, reliable signals
 * instead of alarming red alerts from a single typo.
 */
export function getLetterMasteryLevel(stat?: LetterStat): MasteryLevel {
  if (!stat || stat.attempts === 0) return 'unpracticed';
  const acc = stat.correct / stat.attempts;
  if (stat.errors >= 2 && acc < 0.72) return 'needs_practice';
  if (stat.attempts >= 3 && acc >= 0.8) return 'mastered';
  if (stat.errors === 1 && stat.attempts <= 2) return 'progressing';
  if (acc < 0.65 && stat.attempts >= 2) return 'needs_practice';
  return 'progressing';
}

export function getMasteryLabel(level: MasteryLevel): string {
  switch (level) {
    case 'mastered':
      return 'שליטה טובה';
    case 'progressing':
      return 'מתקדם';
    case 'needs_practice':
      return 'דורש תרגול';
    case 'unpracticed':
      return 'טרם תורגל';
  }
}

export function getTopWeakLetters(
  stats: LearningStats,
  limit = 5,
): Array<{ letter: string; stat: LetterStat; accuracy: number; topConfusion: string | null }> {
  const entries = Object.entries(stats.letters)
    .filter(([, s]) => s.errors > 0 && s.attempts > 0)
    .map(([letter, stat]) => {
      const accuracy = getAccuracyPercent(stat.correct, stat.attempts);
      const sortedConfusions = Object.entries(stat.confusedWith).sort((a, b) => b[1] - a[1]);
      return {
        letter,
        stat,
        accuracy,
        topConfusion: sortedConfusions[0]?.[0] ?? null,
      };
    })
    .sort((a, b) => {
      if (b.stat.errors !== a.stat.errors) return b.stat.errors - a.stat.errors;
      return a.accuracy - b.accuracy;
    });

  return entries.slice(0, limit);
}

export function getStrugglingWords(
  stats: LearningStats,
  bank: readonly WordTask[],
  limit = 8,
): Array<{ task: WordTask; stat: WordStat; accuracy: number }> {
  const byId = new Map(bank.map((t) => [t.id, t]));
  return Object.entries(stats.words)
    .filter(([id, s]) => s.errors > 0 && byId.has(id))
    .map(([id, stat]) => ({
      task: byId.get(id)!,
      stat,
      accuracy: getAccuracyPercent(stat.correct, stat.attempts),
    }))
    .sort((a, b) => {
      if (b.stat.errors !== a.stat.errors) return b.stat.errors - a.stat.errors;
      return a.accuracy - b.accuracy;
    })
    .slice(0, limit);
}

export interface PracticeRecommendation {
  id: string;
  title: string;
  detail: string;
  letters: string[];
  wordIds?: string[];
}

export function getRecommendations(
  stats: LearningStats,
  bank: readonly WordTask[],
): PracticeRecommendation[] {
  const recs: PracticeRecommendation[] = [];
  const weakLetters = getTopWeakLetters(stats, 3);

  if (weakLetters.length > 0) {
    const letters = weakLetters.map((w) => w.letter);
    const first = weakLetters[0];
    recs.push({
      id: 'weak-letters',
      title: `חיזוק האותיות: ${letters.join(' · ')}`,
      detail: first.topConfusion
        ? `זוהה בלבול חוזר בין "${first.letter}" ל-"${first.topConfusion}".`
        : `האותיות שבהן נרשמו הכי הרבה טעויות עד עכשיו.`,
      letters,
    });
  }

  if (stats.finalLetterErrors >= 2) {
    recs.push({
      id: 'final-letters',
      title: 'תרגול אותיות סופיות (ך, ם, ן, ף, ץ)',
      detail: `נרשמו ${stats.finalLetterErrors} טעויות בשימוש באותיות סופיות.`,
      letters: ['ך', 'ם', 'ן', 'ף', 'ץ'],
    });
  }

  const hardWords = getStrugglingWords(stats, bank, 3);
  if (hardWords.length > 0) {
    recs.push({
      id: 'hard-words',
      title: 'חזרה על מילים מאתגרות',
      detail: 'שילוב המילים שדורשות חיזוק יחד עם מילים מוכרות לביטחון.',
      letters: Array.from(new Set(hardWords.flatMap((w) => getTaskRelatedLetters(w.task)))).slice(0, 4),
      wordIds: hardWords.map((w) => w.task.id),
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: 'starter',
      title: 'תרגול קריאה ואיות ברמה קלה',
      detail: 'עדיין לא נצברו מספיק טעויות כדי לסמן קושי — מצוין! המשיכו לתרגל בקצב רגוע.',
      letters: [],
    });
  }

  return recs.slice(0, 3);
}

/**
 * Build a calm, confidence-building queue that blends tasks containing
 * the focused letters/wordIds with regular tasks (about 70% targeted, 30% familiar).
 */
export function buildFocusedTaskQueue(
  bank: readonly WordTask[],
  difficulty: Difficulty,
  focus: FocusedPracticeConfig,
  rng: () => number = Math.random,
): WordTask[] {
  const sameDiff: WordTask[] =
    difficulty === 'letters'
      ? [
          ...buildLetterTaskQueue('regular', rng),
          ...(focus.letters.some((l) => isFinalLetter(stripNiqqud(l)))
            ? buildLetterTaskQueue('finals', rng)
            : []),
        ]
      : bank.filter((t) => t.difficulty === difficulty);
  const pool = sameDiff.length > 0 ? sameDiff : [...bank];
  const targetLetters = new Set(focus.letters.map((l) => stripNiqqud(l)));
  const targetWordIds = new Set(focus.wordIds ?? []);

  const matches = pool.filter((task) => {
    if (targetWordIds.has(task.id)) return true;
    const related = getTaskRelatedLetters(task);
    return related.some((l) => targetLetters.has(l));
  });

  // If difficulty pool has no match, check full bank for matching letter tasks
  const resolvedMatches =
    matches.length > 0
      ? matches
      : bank.filter((task) => getTaskRelatedLetters(task).some((l) => targetLetters.has(l)));

  const shuffledMatches = shuffleArray(resolvedMatches, rng);
  const matchIds = new Set(shuffledMatches.map((t) => t.id));
  const others = shuffleArray(
    pool.filter((t) => !matchIds.has(t.id)),
    rng,
  );

  if (shuffledMatches.length === 0) {
    return shuffleArray(pool, rng);
  }

  const queue: WordTask[] = [];
  let mIdx = 0;
  let oIdx = 0;
  while (mIdx < shuffledMatches.length || oIdx < others.length) {
    if (mIdx < shuffledMatches.length) queue.push(shuffledMatches[mIdx++]);
    if (mIdx < shuffledMatches.length) queue.push(shuffledMatches[mIdx++]);
    if (oIdx < others.length) queue.push(others[oIdx++]);
    if (queue.length >= 18) break;
  }

  return queue;
}

export function getDisplayLabelForTask(task: WordTask): string {
  if (task.type === 'letter_recognition') return `${task.answer} · ${task.exampleWord}`;
  if (task.type === 'spelling') return task.word;
  if (task.type === 'missing_letter') return task.completedDisplay;
  return `${task.targetHighlight} ← ${task.answer}`;
}

export function formatParentReportText(
  progress: PersistentProgress,
  bank: readonly WordTask[],
): string {
  const stats = progress.learningStats;
  const totalAttempts =
    stats.taskTypes.letter_recognition.attempts +
    stats.taskTypes.spelling.attempts +
    stats.taskTypes.missing_letter.attempts +
    stats.taskTypes.meaning.attempts;
  const totalCorrect =
    stats.taskTypes.letter_recognition.correct +
    stats.taskTypes.spelling.correct +
    stats.taskTypes.missing_letter.correct +
    stats.taskTypes.meaning.correct;
  const overallAcc = getAccuracyPercent(totalCorrect, totalAttempts);

  const weakLetters = getTopWeakLetters(stats, 5);
  const hardWords = getStrugglingWords(stats, bank, 8);
  const dateStr = new Date().toLocaleDateString('he-IL');

  const lines: string[] = [
    `דוח התקדמות - מאפיית המילים (${dateStr})`,
    '==========================================',
    `סך הכל תרגילים: ${totalAttempts}`,
    `תשובות נכונות: ${totalCorrect} (${overallAcc}%)`,
    `טעויות באותיות סופיות: ${stats.finalLetterErrors}`,
    '',
    'ביצועים לפי סוג משימה:',
    `- היכרות ושיום אותיות: ${getAccuracyPercent(stats.taskTypes.letter_recognition.correct, stats.taskTypes.letter_recognition.attempts)}% (${stats.taskTypes.letter_recognition.correct}/${stats.taskTypes.letter_recognition.attempts})`,
    `- איות: ${getAccuracyPercent(stats.taskTypes.spelling.correct, stats.taskTypes.spelling.attempts)}% (${stats.taskTypes.spelling.correct}/${stats.taskTypes.spelling.attempts})`,
    `- אות פותחת/חסרה: ${getAccuracyPercent(stats.taskTypes.missing_letter.correct, stats.taskTypes.missing_letter.attempts)}% (${stats.taskTypes.missing_letter.correct}/${stats.taskTypes.missing_letter.attempts})`,
    `- משמעות וחרוזים: ${getAccuracyPercent(stats.taskTypes.meaning.correct, stats.taskTypes.meaning.attempts)}% (${stats.taskTypes.meaning.correct}/${stats.taskTypes.meaning.attempts})`,
    '',
  ];

  if (weakLetters.length > 0) {
    lines.push('אותיות שמומלץ לתרגל:');
    for (const w of weakLetters) {
      const conf = w.topConfusion ? ` (בלבול נפוץ עם: ${w.topConfusion})` : '';
      lines.push(`- ${w.letter}: דיוק ${w.accuracy}% (${w.stat.correct}/${w.stat.attempts})${conf}`);
    }
    lines.push('');
  }

  if (hardWords.length > 0) {
    lines.push('מילים מאתגרות:');
    for (const item of hardWords) {
      lines.push(
        `- ${getDisplayLabelForTask(item.task)}: ${item.stat.errors} טעויות מתוך ${item.stat.attempts} ניסיונות`,
      );
    }
  } else {
    lines.push('עדיין לא נרשמו מילים מאתגרות.');
  }

  return lines.join('\n');
}

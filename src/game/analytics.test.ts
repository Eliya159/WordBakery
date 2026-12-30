import test from 'node:test';
import assert from 'node:assert/strict';
import { WORD_BANK } from '../data/wordBank';
import {
  ALL_HEBREW_LETTERS_WITH_FINALS,
  buildFocusedTaskQueue,
  createEmptyLearningStats,
  formatParentReportText,
  getLetterMasteryLevel,
  getRecommendations,
  getStrugglingWords,
  getTaskRelatedLetters,
  getTopWeakLetters,
  recordChoiceOutcome,
  recordSpellingOutcome,
  sanitizeLearningStats,
  sanitizeReadingSettings,
} from './analytics';
import { stripNiqqud } from './hebrew';
import { sanitizeProgress } from './rules';
import type { MissingLetterTask, SpellingTask } from './types';

test('all easy-level spelling words have valid syllables joining to exact word', () => {
  const easySpelling = WORD_BANK.filter(
    (t): t is SpellingTask => t.difficulty === 'easy' && t.type === 'spelling',
  );
  assert.equal(easySpelling.length, 10);
  for (const task of easySpelling) {
    assert.ok(task.syllables && task.syllables.length >= 1, `${task.id} missing syllables`);
    const joined = task.syllables.join('');
    assert.equal(stripNiqqud(joined), stripNiqqud(task.word), `Syllables mismatch for ${task.id}`);
  }
});

test('spelling mistake attributes error to expected letter, confusion, and final letters', () => {
  const task: SpellingTask = {
    id: 'easy-sp-9',
    difficulty: 'easy',
    type: 'spelling',
    word: 'שָׁלוֹם',
    emoji: '👋',
    clue: 'ברכה',
    hintText: 'מם סופית',
    distractors: ['מ'],
    categoryLabel: 'איות',
  };

  let stats = createEmptyLearningStats();
  stats = recordSpellingOutcome(
    stats,
    task,
    false,
    { ok: false, reason: 'final_letter', mismatchIndex: 3 },
    ['שָׁ', 'ל', 'וֹ', 'מ'],
    '2026-01-01T10:00:00.000Z',
  );

  assert.equal(stats.finalLetterErrors, 1);
  assert.equal(stats.letters['ם']?.errors, 1);
  assert.equal(stats.letters['ם']?.confusedWith['מ'], 1);
  assert.equal(stats.words['easy-sp-9']?.errors, 1);
  assert.equal(stats.taskTypes.spelling.attempts, 1);
  assert.equal(stats.taskTypes.spelling.correct, 0);
});

test('missing letter errors track confusing pairs and build recommendations', () => {
  const task: MissingLetterTask = {
    id: 'med-ml-test',
    difficulty: 'medium',
    type: 'missing_letter',
    answer: 'ק',
    prompt: 'השלימו',
    before: 'מ',
    after: 'ר',
    completedDisplay: 'מקר',
    emoji: '🧊',
    options: ['ק', 'כ', 'ג'],
    hintText: 'אות ק',
    isConfusingPair: true,
    categoryLabel: 'אות מבלבלת',
  };

  let stats = createEmptyLearningStats();
  stats = recordChoiceOutcome(stats, task, false, 'כ');
  stats = recordChoiceOutcome(stats, task, false, 'כ');

  assert.equal(getLetterMasteryLevel(stats.letters['ק']), 'needs_practice');
  const weak = getTopWeakLetters(stats, 3);
  assert.equal(weak[0]?.letter, 'ק');
  assert.equal(weak[0]?.topConfusion, 'כ');

  const recs = getRecommendations(stats, [task]);
  assert.ok(recs.length >= 1);
  assert.ok(recs[0].letters.includes('ק'));
});

test('mastery level avoids alarming parents after a single mistake', () => {
  assert.equal(getLetterMasteryLevel(undefined), 'unpracticed');
  assert.equal(
    getLetterMasteryLevel({ attempts: 1, correct: 0, errors: 1, confusedWith: {}, lastSeenAt: '' }),
    'progressing',
  );
  assert.equal(
    getLetterMasteryLevel({ attempts: 4, correct: 4, errors: 0, confusedWith: {}, lastSeenAt: '' }),
    'mastered',
  );
  assert.equal(
    getLetterMasteryLevel({ attempts: 3, correct: 1, errors: 2, confusedWith: {}, lastSeenAt: '' }),
    'needs_practice',
  );
});

test('focused practice queue prioritizes tasks matching target letters', () => {
  const queue = buildFocusedTaskQueue(
    WORD_BANK,
    'easy',
    { letters: ['ם', 'ן'] },
    () => 0.25,
  );
  assert.ok(queue.length >= 3);
  const matchingCount = queue.filter((t) => {
    const rel = getTaskRelatedLetters(t);
    return rel.includes('ם') || rel.includes('ן');
  }).length;
  assert.ok(matchingCount >= 2, 'Focused queue should contain multiple matching final-letter tasks');
});

test('sanitizeProgress preserves old localStorage saves without readingSettings or learningStats', () => {
  const legacy = {
    coins: 120,
    highScores: { easy: 450, medium: 0, hard: 0 },
    bestCombo: 4,
    totalCorrect: 12,
    unlockedThemes: ['rustic', 'space'],
    activeTheme: 'space',
    lastDifficulty: 'easy',
    lastMode: 'relaxed',
    muted: true,
  };
  const migrated = sanitizeProgress(legacy);
  assert.equal(migrated.coins, 120);
  assert.equal(migrated.activeTheme, 'space');
  assert.equal(migrated.readingSettings.voiceEnabled, true);
  assert.equal(migrated.readingSettings.speechRate, 'slow');
  assert.equal(migrated.learningStats.finalLetterErrors, 0);
  assert.equal(sanitizeReadingSettings({ speechRate: 'invalid' }).speechRate, 'slow');
  assert.equal(sanitizeLearningStats(null).sessions.length, 0);
  assert.equal(ALL_HEBREW_LETTERS_WITH_FINALS.length, 27);
});

test('struggling words and downloadable text report include expected Hebrew content', () => {
  const sp = WORD_BANK.find((t) => t.id === 'easy-sp-1')!;
  let stats = createEmptyLearningStats();
  stats = recordSpellingOutcome(
    stats,
    sp,
    false,
    { ok: false, reason: 'wrong', mismatchIndex: 0 },
    ['כ'],
  );

  const words = getStrugglingWords(stats, WORD_BANK, 5);
  assert.equal(words[0]?.task.id, 'easy-sp-1');

  const progress = sanitizeProgress({ learningStats: stats });
  const report = formatParentReportText(progress, WORD_BANK);
  assert.ok(report.includes('דוח התקדמות'));
  assert.ok(report.includes('בַּיִת'));
});

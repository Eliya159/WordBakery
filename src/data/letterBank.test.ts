import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FINAL_LETTERS_INFO,
  REGULAR_LETTERS,
  buildLetterTaskQueue,
} from './letterBank';
import { createEmptyLearningStats, recordChoiceOutcome } from '../game/analytics';
import { splitHebrewWord, stripNiqqud } from '../game/hebrew';
import { isVoiceDifficulty, sanitizeProgress } from '../game/rules';
import {
  getSolvedNarrationText,
  getTaskNarrationText,
  prepareSpeechText,
} from '../game/speech';

test('letterBank covers all 22 regular letters and all 5 final letters accurately', () => {
  assert.equal(REGULAR_LETTERS.length, 22);
  assert.equal(FINAL_LETTERS_INFO.length, 5);

  const regularSet = new Set(REGULAR_LETTERS.map((l) => l.letter));
  assert.equal(regularSet.size, 22);
  for (const info of REGULAR_LETTERS) {
    assert.ok(/[\u0591-\u05C7]/.test(info.nameVocalized), `Missing niqqud on name for ${info.letter}`);
    assert.ok(/[\u0591-\u05C7]/.test(info.exampleWord), `Missing niqqud on exampleWord for ${info.letter}`);
    const letters = splitHebrewWord(info.exampleWord);
    assert.equal(letters[0], info.letter, `Example word ${info.exampleWord} must start with ${info.letter}`);
  }

  for (const info of FINAL_LETTERS_INFO) {
    assert.ok(info.regularPair, `Missing regularPair for final letter ${info.letter}`);
    assert.ok(/[\u0591-\u05C7]/.test(info.exampleWord), `Missing niqqud on final exampleWord for ${info.letter}`);
    const letters = splitHebrewWord(info.exampleWord);
    assert.equal(
      letters[letters.length - 1],
      info.letter,
      `Final example word ${info.exampleWord} must end with ${info.letter}`,
    );
  }
});

test('buildLetterTaskQueue keeps regular and finals strictly separated with unique options', () => {
  const regularQueue = buildLetterTaskQueue('regular', () => 0.37);
  assert.equal(regularQueue.length, 44);
  for (const task of regularQueue) {
    assert.equal(task.letterGroup, 'regular');
    assert.equal(new Set(task.options).size, 3);
    assert.ok(task.options.includes(task.answer));
    assert.ok(!['ך', 'ם', 'ן', 'ף', 'ץ'].includes(task.answer));
  }

  const finalsQueue = buildLetterTaskQueue('finals', () => 0.61);
  assert.equal(finalsQueue.length, 10);
  for (const task of finalsQueue) {
    assert.equal(task.letterGroup, 'finals');
    assert.equal(new Set(task.options).size, 3);
    assert.ok(task.options.includes(task.answer));
    assert.ok(['ך', 'ם', 'ן', 'ף', 'ץ'].includes(task.answer));
  }
});

test('letter_recognition integrates with speech, voice scoping, progress sanitization, and analytics', () => {
  assert.equal(isVoiceDifficulty('letters'), true);
  assert.equal(isVoiceDifficulty('easy'), true);
  assert.equal(isVoiceDifficulty('medium'), false);
  assert.equal(isVoiceDifficulty('hard'), false);

  const sanitized = sanitizeProgress({ highScores: { easy: 120, medium: 80, hard: 40 }, lastDifficulty: 'easy' });
  assert.equal(sanitized.highScores.letters, 0);
  assert.equal(sanitized.highScores.easy, 120);

  const regularQueue = buildLetterTaskQueue('regular', () => 0.42);
  const tavHearTask = regularQueue.find((t) => t.subKind === 'hear_letter' && t.answer === 'ת')!;
  const tavText = prepareSpeechText(getTaskNarrationText(tavHearTask));
  assert.ok(tavText.includes('מצאו את האות'), `Expected carrier phrase for ת, got: ${tavText}`);
  assert.ok(tavText.includes('תו') && tavText.includes('תפוח'), `Expected letter name + example for ת, got: ${tavText}`);
  assert.notEqual(tavText, 'תו');
  assert.ok(!tavText.includes('לא'), `Unexpected word לא in narration: ${tavText}`);

  for (const task of regularQueue.filter((t) => t.subKind === 'hear_letter')) {
    const spoken = prepareSpeechText(getTaskNarrationText(task));
    assert.ok(spoken.includes('מצאו את האות') && spoken.includes('כמו במילה'), `Missing carrier phrasing for ${task.answer}: ${spoken}`);
    const solved = prepareSpeechText(getSolvedNarrationText(task));
    assert.ok(solved.includes('כל הכבוד') && solved.includes('כמו במילה'), `Missing solved carrier phrasing for ${task.answer}: ${solved}`);
  }

  const finalsQueue = buildLetterTaskQueue('finals', () => 0.42);
  const hearTask = finalsQueue.find((t) => t.subKind === 'hear_letter')!;
  const picTask = finalsQueue.find((t) => t.subKind === 'first_letter')!;

  const hearText = getTaskNarrationText(hearTask);
  assert.ok(hearText.includes('סופית') && hearText.includes('בסוף המילה'));
  const picText = getTaskNarrationText(picTask);
  assert.ok(picText.includes('סופית'));
  const finalSolved = getSolvedNarrationText(hearTask);
  assert.ok(finalSolved.includes('כל הכבוד') && finalSolved.includes('סופית') && finalSolved.includes('בסוף המילה'));

  const wrongOpt = hearTask.options.find((o) => o !== hearTask.answer)!;
  let stats = createEmptyLearningStats();
  stats = recordChoiceOutcome(stats, hearTask, false, wrongOpt);
  assert.equal(stats.taskTypes.letter_recognition.attempts, 1);
  assert.equal(stats.taskTypes.letter_recognition.correct, 0);
  assert.equal(stats.finalLetterErrors, 1);
  assert.equal(stats.letters[stripNiqqud(hearTask.answer)]?.confusedWith[stripNiqqud(wrongOpt)], 1);

  stats = recordChoiceOutcome(stats, hearTask, true, hearTask.answer);
  assert.equal(stats.taskTypes.letter_recognition.attempts, 2);
  assert.equal(stats.taskTypes.letter_recognition.correct, 1);
});

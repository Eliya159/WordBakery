import test from 'node:test';
import assert from 'node:assert/strict';
import { WORD_BANK } from '../data/wordBank';
import { hasNoMidWordFinalLetter, hasProperFinalLetterEnding } from './hebrew';
import type { Difficulty, TaskType } from './types';

test('wordBank has at least 60 items and is evenly balanced across difficulties and types', () => {
  assert.ok(WORD_BANK.length >= 90, `Expected >= 90 items, got ${WORD_BANK.length}`);

  const ids = new Set<string>();
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  const types: TaskType[] = ['spelling', 'missing_letter', 'meaning'];

  for (const item of WORD_BANK) {
    assert.ok(!ids.has(item.id), `Duplicate id found: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.emoji.length > 0, `Missing emoji on ${item.id}`);
    assert.ok(item.hintText.length > 0, `Missing hint on ${item.id}`);
  }

  for (const diff of difficulties) {
    for (const type of types) {
      const count = WORD_BANK.filter((w) => w.difficulty === diff && w.type === type).length;
      assert.equal(count, 10, `Expected 10 items for ${diff}/${type}, got ${count}`);
    }
  }
});

test('all spelling items use accurate Hebrew final letters and have 2-3 distractors', () => {
  const spelling = WORD_BANK.filter((w) => w.type === 'spelling');
  for (const item of spelling) {
    assert.ok(
      hasProperFinalLetterEnding(item.word),
      `Spelling word "${item.word}" (${item.id}) must end with final letter form`,
    );
    assert.ok(
      hasNoMidWordFinalLetter(item.word),
      `Spelling word "${item.word}" (${item.id}) has final letter in mid-word`,
    );
    assert.ok(
      item.distractors.length >= 2 && item.distractors.length <= 3,
      `Spelling word "${item.word}" (${item.id}) should have 2-3 distractors`,
    );
  }
});

test('all missing_letter and meaning items contain unique options including the exact answer', () => {
  for (const item of WORD_BANK) {
    if (item.type === 'missing_letter') {
      assert.equal(item.options.length, 3, `${item.id} should have 3 options`);
      assert.equal(new Set(item.options).size, 3, `${item.id} has duplicate options`);
      assert.ok(item.options.includes(item.answer), `${item.id} options missing answer "${item.answer}"`);
      if (item.before !== undefined || item.after !== undefined) {
        assert.equal(
          `${item.before ?? ''}${item.answer}${item.after ?? ''}`,
          item.completedDisplay,
          `${item.id} completedDisplay mismatch`,
        );
      }
    } else if (item.type === 'meaning') {
      assert.equal(item.options.length, 4, `${item.id} should have 4 options`);
      assert.equal(new Set(item.options).size, 4, `${item.id} has duplicate options`);
      assert.ok(item.options.includes(item.answer), `${item.id} options missing answer "${item.answer}"`);
    }
  }
});

test('all easy-level items include Hebrew niqqud for reading instruction', () => {
  const niqqudRegex = /[\u05B0-\u05C7]/;
  const easyItems = WORD_BANK.filter((w) => w.difficulty === 'easy');
  assert.equal(easyItems.length, 30);

  for (const item of easyItems) {
    if (item.type === 'spelling') {
      assert.ok(niqqudRegex.test(item.word), `${item.id} word "${item.word}" must include niqqud`);
      assert.ok(niqqudRegex.test(item.clue), `${item.id} clue must include niqqud`);
    } else if (item.type === 'missing_letter') {
      assert.ok(niqqudRegex.test(item.completedDisplay), `${item.id} completedDisplay must include niqqud`);
      assert.ok(niqqudRegex.test(item.prompt), `${item.id} prompt must include niqqud`);
      for (const opt of item.options) {
        assert.ok(niqqudRegex.test(opt), `${item.id} option "${opt}" must include niqqud`);
      }
    } else if (item.type === 'meaning') {
      assert.ok(niqqudRegex.test(item.targetHighlight), `${item.id} targetHighlight must include niqqud`);
      assert.ok(niqqudRegex.test(item.prompt), `${item.id} prompt must include niqqud`);
      for (const opt of item.options) {
        assert.ok(niqqudRegex.test(opt), `${item.id} option "${opt}" must include niqqud`);
      }
    }
  }
});

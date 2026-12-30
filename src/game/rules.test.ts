import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSpelling,
  findMatchingUnusedTileId,
  generateSpellingTiles,
  splitHebrewGraphemes,
  splitHebrewWord,
} from './hebrew';
import {
  DEFAULT_PROGRESS,
  FRENZY_BONUS_COINS,
  buildBalancedTaskQueue,
  calculateOrderReward,
  evaluateAchievements,
  formatTimer,
  getComboMultiplier,
  getDuoWinner,
  getHintCost,
  purchaseOrSelectTheme,
  purchaseUpgrade,
  sanitizeProgress,
} from './rules';
import { WORD_BANK } from '../data/wordBank';

test('evaluateSpelling handles exact match, incomplete, wrong, and final letter feedback', () => {
  assert.deepEqual(evaluateSpelling('שלום', ['ש', 'ל', 'ו', 'ם']), { ok: true });

  const incomplete = evaluateSpelling('שלום', ['ש', 'ל']);
  assert.equal(incomplete.ok, false);
  assert.equal(incomplete.reason, 'incomplete');

  const finalErr = evaluateSpelling('שלום', ['ש', 'ל', 'ו', 'מ']);
  assert.equal(finalErr.ok, false);
  assert.equal(finalErr.reason, 'final_letter');
  assert.equal(finalErr.mismatchIndex, 3);
  assert.ok(finalErr.hint?.includes('ם'));

  const wrong = evaluateSpelling('שלום', ['ש', 'ר', 'ו', 'ם']);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'wrong');
  assert.equal(wrong.mismatchIndex, 1);
});

test('generateSpellingTiles includes all word letters plus distractors and shuffles order', () => {
  const tiles = generateSpellingTiles('חלון', ['נ', 'כ', 'ם'], 'test-1', () => 0.42);
  assert.equal(tiles.length, 7);
  const letters = tiles.map((t) => t.letter);
  for (const needed of splitHebrewWord('חלון')) {
    assert.ok(letters.includes(needed));
  }
  assert.ok(letters.includes('נ'));
});

test('findMatchingUnusedTileId matches regular/final keyboard input seamlessly', () => {
  const tiles = [
    { id: '1', letter: 'ש', used: false },
    { id: '2', letter: 'ם', used: false },
    { id: '3', letter: 'ל', used: true },
  ];
  assert.equal(findMatchingUnusedTileId(tiles, 'מ'), '2');
  assert.equal(findMatchingUnusedTileId(tiles, 'ם'), '2');
  assert.equal(findMatchingUnusedTileId(tiles, 'ל'), null);
});

test('scoring, combo multipliers, frenzy bonus, and upgrade bonuses compute correctly', () => {
  assert.equal(getComboMultiplier(1), 1);
  assert.equal(getComboMultiplier(3), 2);
  assert.equal(getComboMultiplier(6), 3);

  const reward = calculateOrderReward({
    difficulty: 'medium',
    newCombo: 3,
    prevFrenzyMeter: 4,
    upgrades: { turbo_oven: 2, tip_jar: 1, helper_robot: 0 },
    usedHint: false,
  });

  assert.equal(reward.multiplier, 2);
  assert.equal(reward.pointsEarned, 300);
  assert.equal(reward.triggeredFrenzy, true);
  assert.equal(reward.nextFrenzyMeter, 0);
  // base 15 + turbo 10 + tip 4 + combo(2-1)*4 + frenzy 25 = 58
  assert.equal(reward.coinsEarned, 15 + 10 + 4 + 4 + FRENZY_BONUS_COINS);
});

test('shop purchases deduct coins, unlock upgrades/themes, and unlock collector achievement', () => {
  const rich = sanitizeProgress({ ...DEFAULT_PROGRESS, coins: 200 });
  assert.equal(getHintCost(rich), 5);

  const up = purchaseUpgrade(rich, 'helper_robot');
  assert.equal(up.ok, true);
  assert.equal(up.progress.coins, 140);
  assert.equal(up.progress.upgrades.helper_robot, 1);
  assert.equal(getHintCost(up.progress), 0);
  assert.ok(up.progress.unlockedAchievements.includes('shop_collector'));

  const th = purchaseOrSelectTheme(up.progress, 'space');
  assert.equal(th.ok, true);
  assert.equal(th.progress.coins, 70);
  assert.equal(th.progress.activeTheme, 'space');
  assert.ok(th.progress.unlockedThemes.includes('space'));

  const broke = purchaseOrSelectTheme(sanitizeProgress({ ...DEFAULT_PROGRESS, coins: 10 }), 'gelato');
  assert.equal(broke.ok, false);
});

test('buildBalancedTaskQueue mixes all 30 tasks per difficulty and formatTimer pads correctly', () => {
  const q = buildBalancedTaskQueue(WORD_BANK, 'easy', () => 0.3);
  assert.equal(q.length, 30);
  assert.equal(formatTimer(120), '2:00');
  assert.equal(formatTimer(9), '0:09');
  assert.equal(formatTimer(-5), '0:00');

  const ach = evaluateAchievements(
    sanitizeProgress({ ...DEFAULT_PROGRESS, totalCorrect: 10, bestCombo: 5 }),
  );
  assert.ok(ach.includes('first_bake'));
  assert.ok(ach.includes('baker_10'));
  assert.ok(ach.includes('combo_5'));
});

test('niqqud grapheme splitting, vocalized matching, and 2-player duo helpers work accurately', () => {
  assert.deepEqual(splitHebrewGraphemes('בַּיִת'), ['בַּ', 'יִ', 'ת']);
  assert.deepEqual(splitHebrewGraphemes('שָׁלוֹם'), ['שָׁ', 'ל', 'וֹ', 'ם']);
  assert.deepEqual(evaluateSpelling('שָׁלוֹם', ['שָׁ', 'ל', 'וֹ', 'ם']), { ok: true });
  assert.equal(evaluateSpelling('שָׁלוֹם', ['שָׁ', 'ל', 'וֹ', 'מ']).reason, 'final_letter');

  const vocalizedTiles = [
    { id: 'v1', letter: 'בַּ', used: false },
    { id: 'v2', letter: 'יִ', used: false },
    { id: 'v3', letter: 'ת', used: false },
  ];
  assert.equal(findMatchingUnusedTileId(vocalizedTiles, 'ב'), 'v1');
  assert.equal(findMatchingUnusedTileId(vocalizedTiles, 'י'), 'v2');

  assert.equal(getDuoWinner(3, 2), 'p1');
  assert.equal(getDuoWinner(1, 4), 'p2');
  assert.equal(getDuoWinner(2, 2), 'tie');
  assert.equal(sanitizeProgress({ lastMode: 'duo' }).lastMode, 'duo');
});

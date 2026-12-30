import test from 'node:test';
import assert from 'node:assert/strict';
import { WORD_BANK } from '../data/wordBank';
import { ALL_HEBREW_LETTERS_WITH_FINALS } from './analytics';
import {
  HEBREW_LETTER_NAMES,
  getLetterSpeechText,
  getSolvedNarrationText,
  getSpeechRateValue,
  getTaskNarrationText,
  isHebrewVoice,
  prepareSpeechText,
  scoreHebrewVoice,
} from './speech';

test('every Hebrew letter including final forms has a natural spoken name', () => {
  for (const ch of ALL_HEBREW_LETTERS_WITH_FINALS) {
    assert.ok(HEBREW_LETTER_NAMES[ch], `Missing spoken name for ${ch}`);
    assert.ok(getLetterSpeechText(ch).length >= 2);
  }
  assert.equal(getLetterSpeechText('ל'), 'למד');
  assert.equal(getLetterSpeechText('ל', true), 'לָמֶד');
  assert.equal(getLetterSpeechText('ת'), 'תו');
  assert.equal(getLetterSpeechText('שָׁ'), 'שין');
  assert.equal(getLetterSpeechText('ם'), 'מם סופית');
  assert.equal(getLetterSpeechText('בַּ', true), 'בֵּית');
});

test('prepareSpeechText applies ktiv-male overrides for ambiguous easy-level words', () => {
  assert.equal(prepareSpeechText('דֹּב'), 'דוב');
  assert.equal(prepareSpeechText('בֹּקֶר'), 'בוקר');
  assert.equal(prepareSpeechText('אָרֹךְ'), 'ארוך');
  assert.equal(prepareSpeechText('עָגֹל'), 'עגול');
  assert.equal(prepareSpeechText('צָהֹב'), 'צהוב');
  assert.equal(prepareSpeechText('בִּחְרוּ חָרוּז לַמִּלָּה:'), 'איזו מילה מתחרזת עם,');
  assert.equal(prepareSpeechText('מָה הַהֶפֶךְ מֵהַמִּלָּה:'), 'מה ההיפך מהמילה,');
  assert.equal(prepareSpeechText('דֹּב', true), 'דֹּב');
  assert.equal(getSpeechRateValue('slow') < getSpeechRateValue('normal'), true);
});

test('task narration and solved confirmation produce clean natural Hebrew text', () => {
  const sp = WORD_BANK.find((t) => t.id === 'easy-sp-6')!; // דֹּב
  const ml = WORD_BANK.find((t) => t.id === 'easy-ml-1')!;
  const mn = WORD_BANK.find((t) => t.id === 'easy-mn-1')!;

  const spText = getTaskNarrationText(sp);
  assert.ok(spText.length > 0 && !/[\u0591-\u05C7]/.test(spText));
  assert.equal(getSolvedNarrationText(sp), 'דוב');

  const mlText = getTaskNarrationText(ml);
  assert.ok(mlText.includes('השלימו'));
  assert.ok(!/[\u0591-\u05C7]/.test(mlText));

  const mnText = getTaskNarrationText(mn);
  assert.ok(mnText.includes('מתחרזת'));
  assert.ok(!/[\u0591-\u05C7]/.test(mnText));
  assert.ok(getSolvedNarrationText(mn).length > 0);
});

test('voice scoring prefers natural/neural Hebrew voices over compact local voices', () => {
  assert.equal(isHebrewVoice({ lang: 'he-IL', name: 'Carmit' }), true);
  assert.equal(isHebrewVoice({ lang: 'en-US', name: 'Samantha' }), false);

  const neuralScore = scoreHebrewVoice({
    lang: 'he-IL',
    name: 'Microsoft Hila Online (Natural) - Hebrew',
    localService: false,
  });
  const compactScore = scoreHebrewVoice({
    lang: 'he',
    name: 'espeak-hebrew-compact',
    localService: true,
  });
  assert.ok(neuralScore > compactScore);
});

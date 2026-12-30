import type { EvaluationFeedback, SpellingTile } from './types';

export const HEBREW_ALPHABET = [
  'א',
  'ב',
  'ג',
  'ד',
  'ה',
  'ו',
  'ז',
  'ח',
  'ט',
  'י',
  'כ',
  'ל',
  'מ',
  'נ',
  'ס',
  'ע',
  'פ',
  'צ',
  'ק',
  'ר',
  'ש',
  'ת',
] as const;

export const REGULAR_TO_FINAL: Record<string, string> = {
  כ: 'ך',
  מ: 'ם',
  נ: 'ן',
  פ: 'ף',
  צ: 'ץ',
};

export const FINAL_TO_REGULAR: Record<string, string> = {
  ך: 'כ',
  ם: 'מ',
  ן: 'נ',
  ף: 'פ',
  ץ: 'צ',
};

export const FINAL_LETTERS = new Set(Object.values(REGULAR_TO_FINAL));

export function isFinalLetter(char: string): boolean {
  return FINAL_LETTERS.has(char);
}

export function toRegularLetter(char: string): string {
  return FINAL_TO_REGULAR[char] ?? char;
}

export function toFinalLetter(char: string): string {
  return REGULAR_TO_FINAL[char] ?? char;
}

export function sameBaseHebrewLetter(a: string, b: string): boolean {
  return toRegularLetter(a) === toRegularLetter(b);
}

/** Remove Hebrew niqqud/cantillation marks and trim whitespace. */
export function stripNiqqud(input: string): string {
  return input.replace(/[\u0591-\u05C7]/g, '').trim();
}

/**
 * Split a vocalized Hebrew word into visual letter+niqqud grapheme clusters.
 * Example: "בַּיִת" -> ["בַּ", "יִ", "ת"], "שָׁלוֹם" -> ["שָׁ", "ל", "וֹ", "ם"].
 */
export function splitHebrewGraphemes(word: string): string[] {
  const cleaned = word.trim();
  if (!cleaned) return [];
  const matches = cleaned.match(/[^\u0591-\u05C7\s][\u0591-\u05C7]*/g);
  return matches ?? [];
}

/** Split a Hebrew word into unvocalized base character slots. */
export function splitHebrewWord(word: string): string[] {
  return Array.from(stripNiqqud(word)).filter((ch) => ch.trim().length > 0);
}

/** Check whether a word properly uses final letters at its end. */
export function hasProperFinalLetterEnding(word: string): boolean {
  const letters = splitHebrewWord(word);
  if (letters.length === 0) return false;
  const last = letters[letters.length - 1];
  return !(last in REGULAR_TO_FINAL);
}

/** Check whether any non-final position erroneously holds a final letter. */
export function hasNoMidWordFinalLetter(word: string): boolean {
  const letters = splitHebrewWord(word);
  for (let i = 0; i < letters.length - 1; i++) {
    if (isFinalLetter(letters[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Deterministic-friendly shuffle using Fisher-Yates.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generate cookie letter tiles for a spelling task, preserving exact Hebrew
 * final forms and mixing 2-3 distractor cookies (never returning unshuffled order).
 */
export function generateSpellingTiles(
  word: string,
  distractors: readonly string[],
  taskId: string,
  rng: () => number = Math.random,
): SpellingTile[] {
  const targetLetters = splitHebrewGraphemes(word);
  const chosenDistractors = distractors.slice(0, 3);
  const combined = [...targetLetters, ...chosenDistractors];

  const tiles: SpellingTile[] = combined.map((letter, idx) => ({
    id: `${taskId}-t-${idx}-${stripNiqqud(letter)}`,
    letter,
    used: false,
  }));

  let shuffled = shuffleArray(tiles, rng);
  // Avoid accidentally showing the exact answer in order on the tray.
  if (
    shuffled.length >= targetLetters.length &&
    targetLetters.length >= 2 &&
    shuffled.slice(0, targetLetters.length).every((t, i) => stripNiqqud(t.letter) === stripNiqqud(targetLetters[i]))
  ) {
    const lastIdx = shuffled.length - 1;
    [shuffled[0], shuffled[lastIdx]] = [shuffled[lastIdx], shuffled[0]];
  }

  return shuffled;
}

/**
 * Validate a player's assembled letters against the target Hebrew word.
 * Distinguishes regular vs final letter errors at word endings and mid-word
 * so kids receive friendly, instructive feedback.
 */
export function evaluateSpelling(
  targetWord: string,
  chosenLetters: readonly string[],
): EvaluationFeedback {
  const target = splitHebrewWord(targetWord);

  if (chosenLetters.length < target.length) {
    return {
      ok: false,
      reason: 'incomplete',
      hint: `עוד ${target.length - chosenLetters.length} אותיות והעוגייה מוכנה לאפייה!`,
    };
  }

  const normalizedChosen = chosenLetters.slice(0, target.length).map((ch) => stripNiqqud(ch));

  // Exact match check first (base letter + exact final form).
  const exactMatch = target.every((ch, idx) => ch === normalizedChosen[idx]);
  if (exactMatch) {
    return { ok: true };
  }

  // Check if all base letters match and only final-letter form differs.
  const allBaseMatch = target.every((ch, idx) => sameBaseHebrewLetter(ch, normalizedChosen[idx]));
  if (allBaseMatch) {
    const mismatchIndex = target.findIndex((ch, idx) => ch !== normalizedChosen[idx]);
    const expected = target[mismatchIndex];
    const isEnd = mismatchIndex === target.length - 1;
    return {
      ok: false,
      reason: 'final_letter',
      mismatchIndex,
      hint: isEnd
        ? `כמעט מושלם! בסוף מילה משתמשים באות סופית: "${expected}"`
        : `שימו לב: באמצע מילה כותבים "${expected}" ולא אות סופית`,
    };
  }

  const mismatchIndex = target.findIndex((ch, idx) => ch !== normalizedChosen[idx]);
  const positionNumber = mismatchIndex + 1;
  return {
    ok: false,
    reason: 'wrong',
    mismatchIndex,
    hint: `בדקו שוב את האות במקום ה-${positionNumber} — אפשר ללחוץ עליה כדי להחליף`,
  };
}

/**
 * Map a keyboard press to the best matching available cookie tile ID,
 * ignoring niqqud marks and accepting regular/final forms if only one is unused.
 */
export function findMatchingUnusedTileId(
  tiles: readonly SpellingTile[],
  key: string,
): string | null {
  const normalized = stripNiqqud(key);
  if (normalized.length !== 1) return null;

  const exact = tiles.find((t) => !t.used && stripNiqqud(t.letter) === normalized);
  if (exact) return exact.id;

  const baseMatch = tiles.find((t) => !t.used && sameBaseHebrewLetter(stripNiqqud(t.letter), normalized));
  return baseMatch ? baseMatch.id : null;
}

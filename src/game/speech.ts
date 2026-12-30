import { stripNiqqud } from './hebrew';
import type { SpeechRate, WordTask } from './types';

/**
 * Natural Hebrew names for all 22 base letters and 5 final forms.
 * Keeps single-letter playback clear and unambiguous across browser TTS voices.
 */
export const HEBREW_LETTER_NAMES: Record<string, string> = {
  א: 'אָלֶף',
  ב: 'בֵּית',
  ג: 'גִּימֶל',
  ד: 'דָּלֶת',
  ה: 'הֵא',
  ו: 'וָו',
  ז: 'זַיִן',
  ח: 'חֵית',
  ט: 'טֵית',
  י: 'יוֹד',
  כ: 'כָּף',
  ך: 'כָּף סוֹפִית',
  ל: 'לָמֶד',
  מ: 'מֵם',
  ם: 'מֵם סוֹפִית',
  נ: 'נוּן',
  ן: 'נוּן סוֹפִית',
  ס: 'סָמֶךְ',
  ע: 'עַיִן',
  פ: 'פֵּא',
  ף: 'פֵּא סוֹפִית',
  צ: 'צָדִי',
  ץ: 'צָדִי סוֹפִית',
  ק: 'קוֹף',
  ר: 'רֵישׁ',
  ש: 'שִׁין',
  ת: 'תָּו',
};

/**
 * Unvocalized ktiv-male fallbacks for easy-level words that browser TTS voices
 * commonly mispronounce once niqqud marks are stripped (e.g. דב -> דוב, בקר -> בוקר).
 */
export const HEBREW_TTS_OVERRIDES: Record<string, string> = {
  דב: 'דוב',
  בקר: 'בוקר',
  ארך: 'ארוך',
  עגל: 'עגול',
  צהב: 'צהוב',
  כסא: 'כיסא',
  מטה: 'מיטה',
  גנה: 'גינה',
  מסבה: 'מסיבה',
  מלה: 'מילה',
  מלים: 'מילים',
  ההפך: 'ההיפך',
  דבש: 'דבש',
  פרח: 'פרח',
  קרח: 'קרח',
  בזנב: 'בזנב',
  חלום: 'חלום',
  שלום: 'שלום',
  בלון: 'בלון',
  חלון: 'חלון',
  זית: 'זית',
  בית: 'בית',
  ירח: 'ירח',
  כלב: 'כלב',
  שמש: 'שמש',
  ספר: 'ספר',
};

export interface SpeechOptions {
  rate?: SpeechRate;
  preferredVoiceURI?: string;
  useNiqqudForTts?: boolean;
}

export function getSpeechRateValue(rate: SpeechRate): number {
  // 0.84 sounds warm and clear for early readers without the robotic drag of <0.78
  return rate === 'slow' ? 0.84 : 0.98;
}

/**
 * Convert ktiv-chaser / vocalized Hebrew words to natural ktiv-male spelling
 * so browser TTS voices pronounce them accurately even without niqqud support.
 */
export function applyTtsPronunciationOverrides(text: string): string {
  const withNaturalPhrasing = text
    .replace(/בחרו\s+חרוז\s+למי?לה\s*,?/g, 'איזו מילה מתחרזת עם,')
    .replace(/מה\s+ההי?פך\s+מהמי?לה\s*,?/g, 'מה ההיפך מהמילה,');

  return withNaturalPhrasing
    .split(/\s+/)
    .map((token) => {
      const match = token.match(/^([^\u05D0-\u05EA]*)([\u05D0-\u05EA]+)([^\u05D0-\u05EA]*)$/);
      if (!match) return token;
      const [, prefix, word, suffix] = match;
      const replacement = HEBREW_TTS_OVERRIDES[word];
      return replacement ? `${prefix}${replacement}${suffix}` : token;
    })
    .join(' ');
}

/**
 * Prepare Hebrew text for speech synthesis:
 * - When useNiqqudForTts is false (default), strips niqqud and applies ktiv-male overrides.
 * - When useNiqqudForTts is true, keeps niqqud for neural voices that support vocalized input.
 */
export function prepareSpeechText(raw: string, useNiqqudForTts = false): string {
  const cleaned = raw
    .replace(/[״׳"']/g, '')
    .replace(/[·•]/g, ', ')
    .replace(/_+/g, ' מה חסר ')
    .replace(/:+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  if (useNiqqudForTts) {
    return cleaned
      .replace(/בִּחְרוּ\s+חָרוּז\s+לַמִּלָּה\s*,?/g, 'אֵיזוֹ מִלָּה מִתְחָרֶזֶת עִם,')
      .replace(/מָה\s+הַהֶפֶךְ\s+מֵהַמִּלָּה\s*,?/g, 'מָה הַהֵיפֶךְ מֵהַמִּלָּה,')
      .replace(/,\s*,+/g, ',')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const unvocalized = stripNiqqud(cleaned);
  return applyTtsPronunciationOverrides(unvocalized)
    .replace(/,\s*,+/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Return the spoken Hebrew name of a letter tile (ignoring attached niqqud). */
export function getLetterSpeechText(letter: string, useNiqqudForTts = false): string {
  const base = stripNiqqud(letter).trim();
  if (!base) return '';
  const name = HEBREW_LETTER_NAMES[base];
  if (name) {
    return useNiqqudForTts ? name : stripNiqqud(name);
  }
  return prepareSpeechText(base, useNiqqudForTts);
}

/** Build a natural Hebrew sentence to read aloud for any letters/easy-level WordTask order. */
export function getTaskNarrationText(task: WordTask, useNiqqudForTts = false): string {
  if (task.type === 'letter_recognition') {
    const letter = getLetterSpeechText(task.answer, useNiqqudForTts);
    const example = prepareSpeechText(task.exampleWord, useNiqqudForTts);
    if (task.subKind === 'hear_letter') {
      return task.letterGroup === 'finals'
        ? `מצאו את האות הסופית, ${letter}, בסוף המילה ${example}.`
        : `מצאו את האות, ${letter}, כמו במילה ${example}.`;
    }
    return task.letterGroup === 'finals'
      ? `באיזו אות סופית נגמרת המילה, ${example}?`
      : `באיזו אות מתחילה המילה, ${example}?`;
  }
  if (task.type === 'spelling') {
    return prepareSpeechText(task.clue, useNiqqudForTts);
  }
  if (task.type === 'missing_letter') {
    const isSingleWord = task.before !== undefined || task.after !== undefined;
    if (isSingleWord) {
      const target = prepareSpeechText(task.completedDisplay, useNiqqudForTts);
      return `השלימו את האות הפותחת במילה, ${target}`;
    }
    return prepareSpeechText(task.prompt, useNiqqudForTts);
  }
  const promptText = prepareSpeechText(task.prompt, useNiqqudForTts);
  const targetText = prepareSpeechText(task.targetHighlight, useNiqqudForTts);
  return `${promptText} ${targetText}`.trim();
}

/** Build the spoken celebratory confirmation after solving an order. */
export function getSolvedNarrationText(task: WordTask, useNiqqudForTts = false): string {
  if (task.type === 'letter_recognition') {
    const letter = getLetterSpeechText(task.answer, useNiqqudForTts);
    const word = prepareSpeechText(task.exampleWord, useNiqqudForTts);
    return task.letterGroup === 'finals'
      ? `כל הכבוד! האות הסופית ${letter}, בסוף המילה ${word}.`
      : `כל הכבוד! האות ${letter}, כמו במילה ${word}.`;
  }
  if (task.type === 'spelling') {
    return prepareSpeechText(task.word, useNiqqudForTts);
  }
  if (task.type === 'missing_letter') {
    return prepareSpeechText(task.completedDisplay, useNiqqudForTts);
  }
  return prepareSpeechText(task.answer, useNiqqudForTts);
}

export interface HebrewVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  score: number;
}

export interface SpeechSupportInfo {
  supported: boolean;
  hasHebrewVoice: boolean;
  voiceName: string | null;
  hebrewVoices: HebrewVoiceOption[];
}

type SpeakingListener = (isSpeaking: boolean) => void;

export function isHebrewVoice(v: Pick<SpeechSynthesisVoice, 'lang' | 'name'>): boolean {
  const lang = v.lang.toLowerCase();
  if (lang.startsWith('he') || lang.startsWith('iw')) return true;
  return /hebrew|עברית|carmit|asaf|avri|hila/i.test(v.name);
}

/**
 * Rank available Hebrew voices so natural/neural voices are picked over
 * older compact system synthesizers whenever multiple voices exist.
 */
export function scoreHebrewVoice(v: Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>): number {
  let score = 0;
  const lang = v.lang.toLowerCase();
  const name = v.name.toLowerCase();

  if (lang === 'he-il') score += 20;
  else if (lang.startsWith('he') || lang.startsWith('iw')) score += 12;

  if (/natural|neural|wavenet|enhanced|premium|online/.test(name)) score += 60;
  if (/hila|avri|carmit|google/.test(name)) score += 28;
  if (/microsoft/.test(name)) score += 16;
  if (/espeak|compact/.test(name)) score -= 20;
  if (!v.localService) score += 8; // cloud-backed browser voices tend to sound more natural

  return score;
}

function getRankedHebrewVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return voices
    .filter((v) => isHebrewVoice(v))
    .sort((a, b) => scoreHebrewVoice(b) - scoreHebrewVoice(a));
}

function pickBestHebrewVoice(
  voices: SpeechSynthesisVoice[],
  preferredVoiceURI?: string,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (preferredVoiceURI) {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (manual) return manual;
  }
  const ranked = getRankedHebrewVoices(voices);
  return ranked[0] ?? null;
}

class HebrewSpeechEngine {
  private speaking = false;
  private listeners = new Set<SpeakingListener>();
  private currentUtteranceId = 0;
  private speakTimer: number | null = null;
  private letterTimer: number | null = null;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  getSupportInfo(preferredVoiceURI?: string): SpeechSupportInfo {
    if (!this.isSupported()) {
      return { supported: false, hasHebrewVoice: false, voiceName: null, hebrewVoices: [] };
    }
    const voices = window.speechSynthesis.getVoices();
    const ranked = getRankedHebrewVoices(voices);
    const chosen = pickBestHebrewVoice(voices, preferredVoiceURI);
    return {
      supported: true,
      hasHebrewVoice: ranked.length > 0,
      voiceName: chosen?.name ?? null,
      hebrewVoices: ranked.map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        score: scoreHebrewVoice(v),
      })),
    };
  }

  subscribe(listener: SpeakingListener): () => void {
    this.listeners.add(listener);
    listener(this.speaking);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setSpeaking(next: boolean): void {
    if (this.speaking === next) return;
    this.speaking = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  private clearTimers(): void {
    if (this.speakTimer !== null) {
      window.clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.letterTimer !== null) {
      window.clearTimeout(this.letterTimer);
      this.letterTimer = null;
    }
  }

  stop(): void {
    this.currentUtteranceId += 1;
    this.clearTimers();
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel edge cases
      }
    }
    this.setSpeaking(false);
  }

  speak(text: string, options: SpeechOptions | SpeechRate = 'slow'): boolean {
    const resolved: SpeechOptions =
      typeof options === 'string' ? { rate: options } : options;
    const rate = resolved.rate ?? 'slow';
    const useNiqqud = Boolean(resolved.useNiqqudForTts);
    const clean = prepareSpeechText(text, useNiqqud);

    if (!clean || !this.isSupported()) {
      this.setSpeaking(false);
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      const wasActive = synth.speaking || synth.pending;
      this.clearTimers();
      synth.cancel();

      const id = ++this.currentUtteranceId;
      this.setSpeaking(true);

      // Slightly longer settle when interrupting active speech prevents clipped syllables
      const settleMs = wasActive ? 100 : 40;
      this.speakTimer = window.setTimeout(() => {
        this.speakTimer = null;
        if (this.currentUtteranceId !== id) return;

        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.lang = 'he-IL';
        utterance.rate = getSpeechRateValue(rate);
        utterance.pitch = 1.0;

        const heVoice = pickBestHebrewVoice(synth.getVoices(), resolved.preferredVoiceURI);
        if (heVoice) {
          utterance.voice = heVoice;
        }

        utterance.onstart = () => {
          if (this.currentUtteranceId === id) {
            this.setSpeaking(true);
          }
        };
        utterance.onend = () => {
          if (this.currentUtteranceId === id) {
            this.setSpeaking(false);
          }
        };
        utterance.onerror = () => {
          if (this.currentUtteranceId === id) {
            this.setSpeaking(false);
          }
        };

        try {
          synth.speak(utterance);
        } catch {
          this.setSpeaking(false);
        }

        // Safety fallback in headless/broken TTS environments where onend never fires
        window.setTimeout(() => {
          if (this.currentUtteranceId === id && !synth.speaking) {
            this.setSpeaking(false);
          }
        }, 4500);
      }, settleMs);

      return true;
    } catch {
      this.setSpeaking(false);
      return false;
    }
  }

  /** Debounce rapid letter taps so cookies don't chop each other off. */
  speakLetter(letter: string, options: SpeechOptions | SpeechRate = 'slow'): boolean {
    const resolved: SpeechOptions =
      typeof options === 'string' ? { rate: options } : options;
    const label = getLetterSpeechText(letter, Boolean(resolved.useNiqqudForTts));
    if (!label || !this.isSupported()) return false;

    if (this.letterTimer !== null) {
      window.clearTimeout(this.letterTimer);
    }
    this.letterTimer = window.setTimeout(() => {
      this.letterTimer = null;
      this.speak(label, resolved);
    }, 90);
    return true;
  }
}

export const bakerySpeech = new HebrewSpeechEngine();

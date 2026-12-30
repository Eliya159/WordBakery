import { shuffleArray, splitHebrewWord } from '../game/hebrew';
import type { LetterInfo, LetterRecognitionTask, LetterSetGroup } from '../game/types';

export const REGULAR_LETTERS: readonly LetterInfo[] = [
  {
    letter: 'א',
    group: 'regular',
    nameVocalized: 'אָלֶף',
    namePlain: 'אלף',
    exampleWord: 'אַרְנָב',
    exampleEmoji: '🐰',
    tip: 'כְּמוֹ בַּמִּלָּה אַרְנָב',
  },
  {
    letter: 'ב',
    group: 'regular',
    nameVocalized: 'בֵּית',
    namePlain: 'בית',
    exampleWord: 'בַּיִת',
    exampleEmoji: '🏠',
    tip: 'כְּמוֹ בַּמִּלָּה בַּיִת',
  },
  {
    letter: 'ג',
    group: 'regular',
    nameVocalized: 'גִּימֶל',
    namePlain: 'גימל',
    exampleWord: 'גָּמָל',
    exampleEmoji: '🐪',
    tip: 'כְּמוֹ בַּמִּלָּה גָּמָל',
  },
  {
    letter: 'ד',
    group: 'regular',
    nameVocalized: 'דָּלֶת',
    namePlain: 'דלת',
    exampleWord: 'דָּג',
    exampleEmoji: '🐟',
    tip: 'כְּמוֹ בַּמִּלָּה דָּג',
  },
  {
    letter: 'ה',
    group: 'regular',
    nameVocalized: 'הֵא',
    namePlain: 'הא',
    exampleWord: 'הַר',
    exampleEmoji: '⛰️',
    tip: 'כְּמוֹ בַּמִּלָּה הַר',
  },
  {
    letter: 'ו',
    group: 'regular',
    nameVocalized: 'וָו',
    namePlain: 'וו',
    exampleWord: 'וֶרֶד',
    exampleEmoji: '🌹',
    tip: 'כְּמוֹ בַּמִּלָּה וֶרֶד',
  },
  {
    letter: 'ז',
    group: 'regular',
    nameVocalized: 'זַיִן',
    namePlain: 'זין',
    exampleWord: 'זַיִת',
    exampleEmoji: '🫒',
    tip: 'כְּמוֹ בַּמִּלָּה זַיִת',
  },
  {
    letter: 'ח',
    group: 'regular',
    nameVocalized: 'חֵית',
    namePlain: 'חית',
    exampleWord: 'חָתוּל',
    exampleEmoji: '🐱',
    tip: 'כְּמוֹ בַּמִּלָּה חָתוּל',
  },
  {
    letter: 'ט',
    group: 'regular',
    nameVocalized: 'טֵית',
    namePlain: 'טית',
    exampleWord: 'טַבַּעַת',
    exampleEmoji: '💍',
    tip: 'כְּמוֹ בַּמִּלָּה טַבַּעַת',
  },
  {
    letter: 'י',
    group: 'regular',
    nameVocalized: 'יוֹד',
    namePlain: 'יוד',
    exampleWord: 'יָרֵחַ',
    exampleEmoji: '🌙',
    tip: 'כְּמוֹ בַּמִּלָּה יָרֵחַ',
  },
  {
    letter: 'כ',
    group: 'regular',
    nameVocalized: 'כָּף',
    namePlain: 'כף',
    exampleWord: 'כֶּלֶב',
    exampleEmoji: '🐶',
    tip: 'כְּמוֹ בַּמִּלָּה כֶּלֶב',
  },
  {
    letter: 'ל',
    group: 'regular',
    nameVocalized: 'לָמֶד',
    namePlain: 'למד',
    exampleWord: 'לֵב',
    exampleEmoji: '❤️',
    tip: 'כְּמוֹ בַּמִּלָּה לֵב',
  },
  {
    letter: 'מ',
    group: 'regular',
    nameVocalized: 'מֵם',
    namePlain: 'מם',
    exampleWord: 'מַיִם',
    exampleEmoji: '💧',
    tip: 'כְּמוֹ בַּמִּלָּה מַיִם',
  },
  {
    letter: 'נ',
    group: 'regular',
    nameVocalized: 'נוּן',
    namePlain: 'נון',
    exampleWord: 'נֵר',
    exampleEmoji: '🕯️',
    tip: 'כְּמוֹ בַּמִּלָּה נֵר',
  },
  {
    letter: 'ס',
    group: 'regular',
    nameVocalized: 'סָמֶךְ',
    namePlain: 'סמך',
    exampleWord: 'סֵפֶר',
    exampleEmoji: '📖',
    tip: 'כְּמוֹ בַּמִּלָּה סֵפֶר',
  },
  {
    letter: 'ע',
    group: 'regular',
    nameVocalized: 'עַיִן',
    namePlain: 'עין',
    exampleWord: 'עוּגָה',
    exampleEmoji: '🎂',
    tip: 'כְּמוֹ בַּמִּלָּה עוּגָה',
  },
  {
    letter: 'פ',
    group: 'regular',
    nameVocalized: 'פֵּא',
    namePlain: 'פא',
    exampleWord: 'פִּיל',
    exampleEmoji: '🐘',
    tip: 'כְּמוֹ בַּמִּלָּה פִּיל',
  },
  {
    letter: 'צ',
    group: 'regular',
    nameVocalized: 'צָדִי',
    namePlain: 'צדי',
    exampleWord: 'צָב',
    exampleEmoji: '🐢',
    tip: 'כְּמוֹ בַּמִּלָּה צָב',
  },
  {
    letter: 'ק',
    group: 'regular',
    nameVocalized: 'קוֹף',
    namePlain: 'קוף',
    exampleWord: 'קֶשֶׁת',
    exampleEmoji: '🌈',
    tip: 'כְּמוֹ בַּמִּלָּה קֶשֶׁת',
  },
  {
    letter: 'ר',
    group: 'regular',
    nameVocalized: 'רֵישׁ',
    namePlain: 'ריש',
    exampleWord: 'רַכֶּבֶת',
    exampleEmoji: '🚂',
    tip: 'כְּמוֹ בַּמִּלָּה רַכֶּבֶת',
  },
  {
    letter: 'ש',
    group: 'regular',
    nameVocalized: 'שִׁין',
    namePlain: 'שין',
    exampleWord: 'שֶׁמֶשׁ',
    exampleEmoji: '☀️',
    tip: 'כְּמוֹ בַּמִּלָּה שֶׁמֶשׁ',
  },
  {
    letter: 'ת',
    group: 'regular',
    nameVocalized: 'תָּו',
    namePlain: 'תו',
    exampleWord: 'תַּפּוּחַ',
    exampleEmoji: '🍎',
    tip: 'כְּמוֹ בַּמִּלָּה תַּפּוּחַ',
  },
];

export const FINAL_LETTERS_INFO: readonly LetterInfo[] = [
  {
    letter: 'ך',
    group: 'finals',
    nameVocalized: 'כָּף סוֹפִית',
    namePlain: 'כף סופית',
    exampleWord: 'מֶלֶךְ',
    exampleEmoji: '👑',
    regularPair: 'כ',
    tip: 'בְּסוֹף מִלָּה, כְּמוֹ מֶלֶךְ',
  },
  {
    letter: 'ם',
    group: 'finals',
    nameVocalized: 'מֵם סוֹפִית',
    namePlain: 'מם סופית',
    exampleWord: 'יָם',
    exampleEmoji: '🌊',
    regularPair: 'מ',
    tip: 'בְּסוֹף מִלָּה, כְּמוֹ יָם',
  },
  {
    letter: 'ן',
    group: 'finals',
    nameVocalized: 'נוּן סוֹפִית',
    namePlain: 'נון סופית',
    exampleWord: 'בַּלּוֹן',
    exampleEmoji: '🎈',
    regularPair: 'נ',
    tip: 'בְּסוֹף מִלָּה, כְּמוֹ בַּלּוֹן',
  },
  {
    letter: 'ף',
    group: 'finals',
    nameVocalized: 'פֵּא סוֹפִית',
    namePlain: 'פא סופית',
    exampleWord: 'כַּף',
    exampleEmoji: '🥄',
    regularPair: 'פ',
    tip: 'בְּסוֹף מִלָּה, כְּמוֹ כַּף',
  },
  {
    letter: 'ץ',
    group: 'finals',
    nameVocalized: 'צָדִי סוֹפִית',
    namePlain: 'צדי סופית',
    exampleWord: 'עֵץ',
    exampleEmoji: '🌳',
    regularPair: 'צ',
    tip: 'בְּסוֹף מִלָּה, כְּמוֹ עֵץ',
  },
];

export const ALL_LETTERS_INFO: readonly LetterInfo[] = [...REGULAR_LETTERS, ...FINAL_LETTERS_INFO];

export function getLettersByGroup(group: LetterSetGroup): readonly LetterInfo[] {
  return group === 'finals' ? FINAL_LETTERS_INFO : REGULAR_LETTERS;
}

export function getLetterInfo(letter: string): LetterInfo | undefined {
  return ALL_LETTERS_INFO.find((item) => item.letter === letter);
}

function makeThreeOptions(
  target: LetterInfo,
  pool: readonly LetterInfo[],
  rng: () => number,
): [string, string, string] {
  const others = shuffleArray(
    pool.filter((item) => item.letter !== target.letter).map((item) => item.letter),
    rng,
  );
  const picks = [target.letter, others[0], others[1]];
  const shuffled = shuffleArray(picks, rng);
  return [shuffled[0], shuffled[1], shuffled[2]];
}

/**
 * Build a calm, rotating queue of letter-recognition tasks for either the
 * 22 regular letters or the 5 final letters separately.
 */
export function buildLetterTaskQueue(
  group: LetterSetGroup = 'regular',
  rng: () => number = Math.random,
): LetterRecognitionTask[] {
  const pool = getLettersByGroup(group);
  const hearOrder = shuffleArray(pool, rng);
  const pictureOrder = shuffleArray(pool, rng);

  const hearTasks: LetterRecognitionTask[] = hearOrder.map((info) => ({
    id: `let-hear-${group}-${info.letter}`,
    difficulty: 'letters',
    type: 'letter_recognition',
    subKind: 'hear_letter',
    letterGroup: group,
    answer: info.letter,
    letterName: info.nameVocalized,
    exampleWord: info.exampleWord,
    emoji: '🎧',
    options: makeThreeOptions(info, pool, rng),
    hintText:
      group === 'finals' && info.regularPair
        ? `זוֹ צוּרָה סוֹפִית שֶׁל הָאוֹת ${info.regularPair} — ${info.tip}`
        : info.tip,
    categoryLabel: group === 'finals' ? 'אוֹת סוֹפִית לְפִי שְׁמִיעָה' : 'שִׁיּוּם אוֹת לְפִי שְׁמִיעָה',
    regularPair: info.regularPair,
  }));

  const pictureTasks: LetterRecognitionTask[] = pictureOrder.map((info) => {
    const wordLetters = splitHebrewWord(info.exampleWord);
    const targetDisplay =
      group === 'finals' ? wordLetters[wordLetters.length - 1] : wordLetters[0];
    return {
      id: `let-pic-${group}-${info.letter}`,
      difficulty: 'letters',
      type: 'letter_recognition',
      subKind: 'first_letter',
      letterGroup: group,
      answer: targetDisplay || info.letter,
      letterName: info.nameVocalized,
      exampleWord: info.exampleWord,
      emoji: info.exampleEmoji,
      options: makeThreeOptions(info, pool, rng),
      hintText:
        group === 'finals'
          ? `מְחַפְּשִׂים אֶת הָאוֹת בַּסּוֹף שֶׁל "${info.exampleWord}"`
          : `אֶפְשָׁר לְהַקְשִׁיב לַצְּלִיל הָרִאשׁוֹן שֶׁל "${info.exampleWord}"`,
      categoryLabel: group === 'finals' ? 'אוֹת סוֹפִית בַּתְּמוּנָה' : 'אוֹת פּוֹתַחַת בַּתְּמוּנָה',
      regularPair: info.regularPair,
    };
  });

  const queue: LetterRecognitionTask[] = [];
  for (let i = 0; i < Math.max(hearTasks.length, pictureTasks.length); i++) {
    if (hearTasks[i]) queue.push(hearTasks[i]);
    if (pictureTasks[i]) queue.push(pictureTasks[i]);
  }
  return queue;
}

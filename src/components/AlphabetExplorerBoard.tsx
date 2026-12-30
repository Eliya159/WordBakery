import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { getLettersByGroup } from '../data/letterBank';
import { bakeryAudio } from '../game/audio';
import { bakerySpeech, type SpeechOptions } from '../game/speech';
import type { LetterInfo, LetterSetGroup } from '../game/types';

interface AlphabetExplorerBoardProps {
  letterGroup: LetterSetGroup;
  voiceEnabled: boolean;
  isSpeaking: boolean;
  speechOptions: SpeechOptions;
}

export function AlphabetExplorerBoard({
  letterGroup,
  voiceEnabled,
  isSpeaking,
  speechOptions,
}: AlphabetExplorerBoardProps) {
  const letters = getLettersByGroup(letterGroup);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [letterGroup]);

  const current: LetterInfo = letters[selectedIndex] ?? letters[0];

  const speakEntry = (info: LetterInfo) => {
    if (!voiceEnabled) return;
    bakerySpeech.speakLetter(info.letter, speechOptions);
  };

  const handleSelect = (idx: number) => {
    const info = letters[idx];
    if (!info) return;
    bakeryAudio.playDoughClick();
    setSelectedIndex(idx);
    speakEntry(info);
  };

  const handlePrev = () => {
    const nextIdx = selectedIndex === 0 ? letters.length - 1 : selectedIndex - 1;
    handleSelect(nextIdx);
  };

  const handleNext = () => {
    const nextIdx = (selectedIndex + 1) % letters.length;
    handleSelect(nextIdx);
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full" dir="rtl">
      {/* Top Showcase Card for the Selected Letter */}
      <div
        className="w-full max-w-2xl rounded-3xl border-4 px-5 py-5 sm:px-7 sm:py-6 shadow-inner flex flex-col sm:flex-row items-center justify-between gap-5"
        style={{
          background: 'var(--surface-alt)',
          borderColor: 'var(--surface-border)',
          color: 'var(--ink)',
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl cookie-tile flex items-center justify-center text-6xl sm:text-7xl font-black font-display shrink-0"
            aria-label={`האות ${current.namePlain}`}
          >
            {current.letter}
          </div>

          <div className="flex flex-col gap-1 text-right">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-3xl sm:text-4xl font-black font-display leading-none">
                {current.nameVocalized}
              </h3>
              {current.regularPair && (
                <span
                  className="text-sm font-extrabold"
                  style={{ color: 'var(--sky-dark)' }}
                >
                  (סוֹפִית שֶׁל {current.regularPair})
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 mt-1">
              <span className="text-4xl leading-none select-none" aria-hidden="true">
                {current.exampleEmoji}
              </span>
              <span className="text-2xl sm:text-3xl font-black font-display" style={{ color: 'var(--accent)' }}>
                {current.exampleWord}
              </span>
            </div>

            <p className="text-xs sm:text-sm font-bold" style={{ color: 'var(--ink-muted)' }}>
              {current.tip}
            </p>
          </div>
        </div>

        <div className="flex sm:flex-col items-center gap-2 shrink-0">
          {voiceEnabled && (
            <button
              type="button"
              onClick={() => speakEntry(current)}
              className={`tactile-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-b-4 font-extrabold text-sm cursor-pointer whitespace-nowrap ${
                isSpeaking ? 'anim-speaking' : ''
              }`}
              style={{
                background: 'var(--sky)',
                borderColor: 'var(--sky-dark)',
                color: '#103B54',
              }}
            >
              <Volume2 className="w-5 h-5 shrink-0" />
              <span>השמיעו</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="האות הקודמת"
              className="tactile-btn w-10 h-10 rounded-xl border-2 border-b-3 flex items-center justify-center cursor-pointer"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--surface-border)',
                color: 'var(--ink)',
              }}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <span className="text-xs font-extrabold tabular-nums min-w-[40px] text-center" style={{ color: 'var(--ink-muted)' }}>
              {selectedIndex + 1}/{letters.length}
            </span>
            <button
              type="button"
              onClick={handleNext}
              aria-label="האות הבאה"
              className="tactile-btn w-10 h-10 rounded-xl border-2 border-b-3 flex items-center justify-center cursor-pointer"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--surface-border)',
                color: 'var(--ink)',
              }}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Letter Cookie Grid */}
      <div className="w-full max-w-3xl flex flex-col items-center gap-2.5">
        <p className="text-xs sm:text-sm font-bold text-center" style={{ color: 'var(--ink-muted)' }}>
          {letterGroup === 'finals'
            ? 'לחצו על כל אות סופית כדי לשמוע את שמה ולראות מילה שמסתיימת בה'
            : 'לחצו על כל אות כדי לשמוע את שמה ולראות מילה לדוגמה'}
        </p>

        <div
          className={
            letterGroup === 'finals'
              ? 'flex flex-wrap items-center justify-center gap-3.5 py-1'
              : 'grid grid-cols-5 sm:grid-cols-8 md:grid-cols-11 gap-2.5 w-full py-1'
          }
          dir="rtl"
          aria-label={letterGroup === 'finals' ? 'לוח 5 האותיות הסופיות' : 'לוח 22 האותיות הרגילות'}
        >
          {letters.map((info, idx) => {
            const active = idx === selectedIndex;
            return (
              <button
                key={info.letter}
                type="button"
                onClick={() => handleSelect(idx)}
                aria-pressed={active}
                aria-label={`האות ${info.namePlain} - ${info.exampleWord}`}
                className={`tactile-btn rounded-2xl border-2 border-b-4 font-display font-black flex flex-col items-center justify-center cursor-pointer ${
                  letterGroup === 'finals'
                    ? 'w-18 h-20 sm:w-22 sm:h-24 text-4xl sm:text-5xl'
                    : 'min-h-[56px] sm:min-h-[62px] text-2xl sm:text-3xl'
                }`}
                style={{
                  background: active ? 'var(--butter)' : '#FFF6E0',
                  borderColor: active ? 'var(--butter-dark)' : '#D4A56A',
                  color: '#4E342E',
                  boxShadow: active ? '0 0 0 2px var(--butter-dark)' : undefined,
                }}
              >
                <span className="leading-none">{info.letter}</span>
                {letterGroup === 'finals' && info.regularPair && (
                  <span className="text-xs font-extrabold opacity-75 mt-1">
                    {info.regularPair}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

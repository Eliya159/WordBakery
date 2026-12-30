import { useEffect, useState } from 'react';
import { Delete, Lightbulb, Send, Volume2 } from 'lucide-react';
import { getLetterInfo } from '../data/letterBank';
import { splitHebrewWord } from '../game/hebrew';
import type {
  LetterRecognitionTask,
  MeaningTask,
  MissingLetterTask,
  SpellingTask,
  SpellingTile,
  WordTask,
} from '../game/types';
import { CoinIcon } from './BakeryIcons';

interface TaskBoardProps {
  task: WordTask;
  tiles: SpellingTile[];
  placedTileIds: string[];
  meaningOptions: string[];
  hintCost: number;
  hintUsed: boolean;
  revealedHintMessage: string | null;
  feedbackBanner: { kind: 'error' | 'hint' | 'success'; text: string } | null;
  shakeKey: number;
  isSolved: boolean;
  wrongChoice: string | null;
  voiceEnabled: boolean;
  showSyllablesHelper: boolean;
  isSpeaking: boolean;
  onSpeakWord: (word: string) => void;
  onSpeakCurrentOrder?: () => void;
  onPickSpellingTile: (tileId: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onClearSlots: () => void;
  onSubmitSpelling: () => void;
  onPickChoice: (choice: string) => void;
  onRequestHint: () => void;
}

export function TaskBoard({
  task,
  tiles,
  placedTileIds,
  meaningOptions,
  hintCost,
  hintUsed,
  revealedHintMessage,
  feedbackBanner,
  shakeKey,
  isSolved,
  wrongChoice,
  voiceEnabled,
  showSyllablesHelper,
  isSpeaking,
  onSpeakWord,
  onSpeakCurrentOrder,
  onPickSpellingTile,
  onRemoveSlot,
  onClearSlots,
  onSubmitSpelling,
  onPickChoice,
  onRequestHint,
}: TaskBoardProps) {
  const [syllablesExpanded, setSyllablesExpanded] = useState(false);

  useEffect(() => {
    setSyllablesExpanded(false);
  }, [task.id]);
  const renderHintButton = () => (
    <button
      type="button"
      disabled={isSolved}
      onClick={onRequestHint}
      className="tactile-btn inline-flex items-center gap-2 px-4 py-2 rounded-2xl border-2 border-b-4 font-bold text-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
      style={{
        background: 'var(--butter)',
        borderColor: 'var(--butter-dark)',
        color: '#4E342E',
      }}
      aria-label="קבלת רמז"
    >
      <Lightbulb className="w-4 h-4" />
      <span>רמז</span>
      {hintCost === 0 ? (
        <span className="text-xs font-extrabold">(חינם)</span>
      ) : (
        <span className="inline-flex items-center gap-0.5 text-xs font-extrabold tabular-nums">
          <CoinIcon className="w-3.5 h-3.5" />
          {hintCost}
        </span>
      )}
    </button>
  );

  const renderFeedback = () => {
    const message = feedbackBanner?.text || (hintUsed ? revealedHintMessage : null);
    if (!message) return null;
    const isSuccess = feedbackBanner?.kind === 'success';
    const isError = feedbackBanner?.kind === 'error';

    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-xl mx-auto px-4 py-2.5 rounded-2xl border-2 text-center font-bold text-sm sm:text-base anim-bake-pop"
        style={
          isSuccess
            ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)', color: '#1B5E20' }
            : isError
              ? { background: '#FFF1E6', borderColor: '#E68A5C', color: '#7D3212' }
              : { background: '#FFF8D6', borderColor: 'var(--butter-dark)', color: '#5A3E00' }
        }
      >
        {message}
      </div>
    );
  };

  if (task.type === 'letter_recognition') {
    const lrTask = task as LetterRecognitionTask;
    const isHear = lrTask.subKind === 'hear_letter';
    const resolvedExampleEmoji = getLetterInfo(lrTask.answer)?.exampleEmoji ?? '';

    return (
      <div
        key={`${task.id}-${shakeKey}`}
        className={`flex flex-col items-center gap-5 w-full ${shakeKey > 0 && feedbackBanner?.kind === 'error' ? 'anim-shake' : ''}`}
      >
        <div
          className="w-full max-w-2xl rounded-3xl border-4 px-5 py-6 text-center shadow-inner flex flex-col items-center gap-3"
          style={{
            background: 'var(--surface-alt)',
            borderColor: 'var(--surface-border)',
          }}
        >
          {isHear ? (
            <>
              <button
                type="button"
                onClick={() =>
                  onSpeakCurrentOrder ? onSpeakCurrentOrder() : onSpeakWord(lrTask.letterName)
                }
                aria-label="הקשיבו לשם האות"
                className={`tactile-btn inline-flex items-center gap-2.5 px-7 py-4 rounded-3xl border-3 border-b-[6px] font-display font-black text-xl sm:text-2xl cursor-pointer ${
                  isSpeaking ? 'anim-speaking' : ''
                }`}
                style={{
                  background: 'var(--sky)',
                  borderColor: 'var(--sky-dark)',
                  color: '#103B54',
                }}
              >
                <Volume2 className="w-7 h-7 shrink-0" />
                <span>הַקְשִׁיבוּ לָאוֹת</span>
              </button>
              <p className="text-sm sm:text-base font-bold" style={{ color: isSolved ? '#1B5E20' : 'var(--ink-muted)' }}>
                {isSolved
                  ? `${lrTask.letterName} · ${lrTask.exampleWord} ${resolvedExampleEmoji}`
                  : lrTask.letterGroup === 'finals'
                    ? 'בִּחְרוּ אֶת הָאוֹת הַסּוֹפִית שֶׁשְּׁמַעְתֶּם'
                    : 'בִּחְרוּ אֶת הָעוּגִיָּה עִם הָאוֹת שֶׁשְּׁמַעְתֶּם'}
              </p>
            </>
          ) : (
            <>
              <div className="text-6xl sm:text-7xl leading-none select-none" aria-hidden="true">
                {lrTask.emoji}
              </div>
              <p className="text-lg sm:text-xl font-extrabold font-display" style={{ color: 'var(--ink)' }}>
                {lrTask.letterGroup === 'finals'
                  ? 'בְּאֵיזוֹ אוֹת סוֹפִית נִגְמֶרֶת הַמִּלָּה?'
                  : 'בְּאֵיזוֹ אוֹת מַתְחִילָה הַתְּמוּנָה?'}
              </p>
              {isSolved ? (
                <p className="text-2xl sm:text-3xl font-black font-display anim-bake-pop" style={{ color: '#1B5E20' }}>
                  {lrTask.exampleWord} · {lrTask.letterName}
                </p>
              ) : (
                voiceEnabled && (
                  <button
                    type="button"
                    onClick={() => onSpeakWord(lrTask.exampleWord)}
                    className={`tactile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                      isSpeaking ? 'anim-speaking' : ''
                    }`}
                    style={{
                      background: 'var(--sky)',
                      borderColor: 'var(--sky-dark)',
                      color: '#103B54',
                    }}
                  >
                    <Volume2 className="w-4 h-4 shrink-0" />
                    <span>שמעו את המילה</span>
                  </button>
                )
              )}
            </>
          )}
        </div>

        {renderFeedback()}

        <div
          className="flex flex-wrap items-center justify-center gap-4 sm:gap-5"
          dir="rtl"
          aria-label="בחירת עוגיית אות"
        >
          {meaningOptions.map((opt) => {
            const isWrongPicked = wrongChoice === opt;
            const isRightSolved = isSolved && opt === lrTask.answer;
            return (
              <button
                key={opt}
                type="button"
                disabled={isSolved}
                onClick={() => onPickChoice(opt)}
                aria-label={`בחירת האות ${opt}`}
                className={`cookie-tile min-w-[104px] sm:min-w-[128px] h-24 sm:h-28 px-5 rounded-3xl text-5xl sm:text-6xl font-black font-display flex items-center justify-center relative cursor-pointer disabled:cursor-default ${
                  isRightSolved ? 'anim-bake-pop' : ''
                }`}
                style={
                  isRightSolved
                    ? {
                        background: 'var(--mint-soft)',
                        borderColor: 'var(--mint)',
                        color: '#1B5E20',
                        boxShadow: '0 6px 0 var(--mint)',
                      }
                    : isWrongPicked
                      ? {
                          background: '#FFE4DC',
                          borderColor: '#D96B52',
                          color: '#802B19',
                          boxShadow: '0 4px 0 #D96B52',
                        }
                      : undefined
                }
              >
                <span>{opt}</span>
                <span className="w-2 h-2 rounded-full absolute top-3 right-3 opacity-35" style={{ background: '#4E342E' }} aria-hidden="true" />
                <span className="w-2 h-2 rounded-full absolute bottom-3 left-3 opacity-30" style={{ background: '#4E342E' }} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="pt-1">{renderHintButton()}</div>
      </div>
    );
  }

  if (task.type === 'spelling') {
    const spellingTask = task as SpellingTask;
    const targetLetters = splitHebrewWord(spellingTask.word);
    const placedTiles = placedTileIds
      .map((id) => tiles.find((t) => t.id === id))
      .filter((t): t is SpellingTile => Boolean(t));
    const isFull = placedTiles.length === targetLetters.length;

    return (
      <div
        key={`${task.id}-${shakeKey}`}
        className={`flex flex-col items-center gap-4 w-full ${shakeKey > 0 && feedbackBanner?.kind === 'error' ? 'anim-shake' : ''}`}
      >
        {/* Baking sheet slots */}
        <div
          className="w-full max-w-2xl rounded-3xl border-4 px-4 py-5 flex flex-col items-center gap-3 shadow-inner"
          style={{
            background: 'var(--surface-alt)',
            borderColor: 'var(--surface-border)',
          }}
        >
          <div className="flex items-center justify-center flex-wrap gap-2.5 sm:gap-3" dir="rtl" aria-label="תבנית הרכבת המילה">
            {targetLetters.map((_, idx) => {
              const placed = placedTiles[idx];
              return (
                <button
                  key={`slot-${idx}`}
                  type="button"
                  disabled={!placed || isSolved}
                  onClick={() => placed && onRemoveSlot(idx)}
                  aria-label={placed ? `הסרת האות ${placed.letter} ממקום ${idx + 1}` : `משבצת ריקה ${idx + 1}`}
                  className={`w-13 h-14 sm:w-16 sm:h-16 rounded-2xl text-2xl sm:text-3xl font-black font-display flex items-center justify-center transition-transform cursor-pointer ${
                    placed ? (isSolved ? 'anim-bake-pop' : 'cookie-tile') : 'border-3 border-dashed'
                  }`}
                  style={
                    placed
                      ? isSolved
                        ? {
                            background: 'var(--mint-soft)',
                            border: '3px solid var(--mint)',
                            color: '#1B5E20',
                          }
                        : undefined
                      : {
                          background: 'rgba(255,255,255,0.65)',
                          borderColor: 'var(--counter-front)',
                          color: 'var(--ink-muted)',
                        }
                  }
                >
                  {placed ? placed.letter : ''}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-semibold text-center" style={{ color: 'var(--ink-muted)' }}>
            לחצו על עוגיות האותיות לפי הסדר מימין לשמאל · אפשר גם להקליד במקלדת
          </p>

          {/* Reading support bar for early readers (syllables & hear word) */}
          {(voiceEnabled || (showSyllablesHelper && spellingTask.syllables && spellingTask.syllables.length > 0)) && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              {voiceEnabled && (
                <button
                  type="button"
                  onClick={() => onSpeakWord(spellingTask.word)}
                  className={`tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                    isSpeaking ? 'anim-speaking' : ''
                  }`}
                  style={{
                    background: 'var(--sky)',
                    borderColor: 'var(--sky-dark)',
                    color: '#103B54',
                  }}
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>שמעו את המילה</span>
                </button>
              )}

              {showSyllablesHelper && spellingTask.syllables && spellingTask.syllables.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSyllablesExpanded((prev) => !prev)}
                  aria-expanded={syllablesExpanded}
                  className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                  style={{
                    background: syllablesExpanded ? 'var(--butter)' : 'var(--surface)',
                    borderColor: syllablesExpanded ? 'var(--butter-dark)' : 'var(--surface-border)',
                    color: '#4E342E',
                  }}
                >
                  <span>{syllablesExpanded ? 'הסתירו הברות' : 'חלוקה להברות'}</span>
                </button>
              )}
            </div>
          )}

          {showSyllablesHelper &&
            syllablesExpanded &&
            spellingTask.syllables &&
            spellingTask.syllables.length > 0 && (
              <div
                className="flex items-center justify-center gap-2 text-2xl sm:text-3xl font-black font-display pt-1 anim-bake-pop"
                style={{ color: 'var(--accent)' }}
                dir="rtl"
                aria-label={`הברות המילה: ${spellingTask.syllables.join(', ')}`}
              >
                {spellingTask.syllables.map((syl, i) => (
                  <span key={`${syl}-${i}`} className="inline-flex items-center gap-2">
                    <span>{syl}</span>
                    {i < spellingTask.syllables!.length - 1 && (
                      <span className="text-base opacity-50" aria-hidden="true">·</span>
                    )}
                  </span>
                ))}
              </div>
            )}
        </div>

        {/* Feedback / hint banner */}
        {renderFeedback()}

        {/* Cookie tray */}
        <div
          className="flex flex-wrap items-center justify-center gap-3 sm:gap-3.5 max-w-2xl py-1"
          dir="rtl"
          aria-label="מגש עוגיות אותיות"
        >
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              disabled={tile.used || isSolved || isFull}
              onClick={() => onPickSpellingTile(tile.id)}
              aria-label={`בחירת האות ${tile.letter}`}
              className="cookie-tile w-14 h-14 sm:w-16 sm:h-16 rounded-2xl text-2xl sm:text-3xl font-black font-display flex items-center justify-center cursor-pointer disabled:opacity-25 disabled:scale-90 disabled:shadow-none disabled:cursor-default relative"
            >
              <span>{tile.letter}</span>
              {/* Cute tiny chocolate chip accents */}
              <span
                className="w-1.5 h-1.5 rounded-full absolute top-2 right-2 opacity-35"
                style={{ background: '#5D3A1A' }}
                aria-hidden="true"
              />
              <span
                className="w-1.5 h-1.5 rounded-full absolute bottom-2 left-2.5 opacity-30"
                style={{ background: '#5D3A1A' }}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>

        {/* Action row */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {renderHintButton()}

          <button
            type="button"
            disabled={placedTiles.length === 0 || isSolved}
            onClick={onClearSlots}
            className="tactile-btn inline-flex items-center gap-2 px-4 py-2 rounded-2xl border-2 border-b-4 font-bold text-sm cursor-pointer disabled:opacity-45 whitespace-nowrap"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--surface-border)',
              color: 'var(--ink)',
            }}
          >
            <Delete className="w-4 h-4" />
            <span>ניקוי</span>
          </button>

          <button
            type="button"
            disabled={!isFull || isSolved}
            onClick={onSubmitSpelling}
            className="tactile-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl border-b-4 font-extrabold text-base cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            style={{
              background: isFull ? 'var(--accent)' : '#E5DDD0',
              borderColor: isFull ? 'var(--accent-dark)' : '#C2B6A3',
              color: isFull ? '#FFFFFF' : '#6A5B4B',
            }}
          >
            <Send className="w-4 h-4" />
            <span>אפו והגישו!</span>
          </button>
        </div>
      </div>
    );
  }

  if (task.type === 'missing_letter') {
    const mlTask = task as MissingLetterTask;
    const isSingleWord = mlTask.before !== undefined || mlTask.after !== undefined;

    return (
      <div
        key={`${task.id}-${shakeKey}`}
        className={`flex flex-col items-center gap-5 w-full ${shakeKey > 0 && feedbackBanner?.kind === 'error' ? 'anim-shake' : ''}`}
      >
        <div
          className="w-full max-w-2xl rounded-3xl border-4 px-5 py-6 text-center shadow-inner"
          style={{
            background: 'var(--surface-alt)',
            borderColor: 'var(--surface-border)',
          }}
        >
          {isSingleWord ? (
            <div className="flex items-center justify-center gap-1 text-4xl sm:text-5xl font-black font-display tracking-wide" dir="rtl">
              <span>{mlTask.before}</span>
              <span
                className="inline-flex items-center justify-center min-w-[54px] h-14 sm:min-w-[66px] sm:h-16 px-2 rounded-2xl border-3 mx-1"
                style={
                  isSolved
                    ? { background: 'var(--mint-soft)', borderColor: 'var(--mint)', color: '#1B5E20' }
                    : { background: 'var(--surface)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                }
              >
                {isSolved ? mlTask.answer : '?'}
              </span>
              <span>{mlTask.after}</span>
            </div>
          ) : (
            <p className="text-2xl sm:text-3xl font-extrabold font-display leading-relaxed" dir="rtl">
              {isSolved ? mlTask.completedDisplay : mlTask.prompt}
            </p>
          )}
        </div>

        {renderFeedback()}

        <div className="flex flex-wrap items-center justify-center gap-4" dir="rtl" aria-label="בחירת עוגייה מתאימה">
          {meaningOptions.map((opt) => {
            const isWrongPicked = wrongChoice === opt;
            const isRightSolved = isSolved && opt === mlTask.answer;
            return (
              <button
                key={opt}
                type="button"
                disabled={isSolved}
                onClick={() => onPickChoice(opt)}
                className={`cookie-tile min-w-[96px] sm:min-w-[118px] h-20 sm:h-24 px-5 rounded-3xl text-3xl sm:text-4xl font-black font-display flex items-center justify-center relative cursor-pointer disabled:cursor-default ${
                  isRightSolved ? 'anim-bake-pop' : ''
                }`}
                style={
                  isRightSolved
                    ? {
                        background: 'var(--mint-soft)',
                        borderColor: 'var(--mint)',
                        color: '#1B5E20',
                        boxShadow: '0 6px 0 var(--mint)',
                      }
                    : isWrongPicked
                      ? {
                          background: '#FFE4DC',
                          borderColor: '#D96B52',
                          color: '#802B19',
                          boxShadow: '0 4px 0 #D96B52',
                        }
                      : undefined
                }
              >
                <span>{opt}</span>
                {/* Choc chips */}
                <span className="w-2 h-2 rounded-full absolute top-3 right-3 opacity-35" style={{ background: '#4E342E' }} aria-hidden="true" />
                <span className="w-2 h-2 rounded-full absolute bottom-3 left-3 opacity-30" style={{ background: '#4E342E' }} aria-hidden="true" />
                <span className="w-1.5 h-1.5 rounded-full absolute top-4 left-4 opacity-25" style={{ background: '#4E342E' }} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="pt-1">{renderHintButton()}</div>
      </div>
    );
  }

  // Meaning task (4 cookies)
  const meaningTask = task as MeaningTask;
  return (
    <div
      key={`${task.id}-${shakeKey}`}
      className={`flex flex-col items-center gap-5 w-full ${shakeKey > 0 && feedbackBanner?.kind === 'error' ? 'anim-shake' : ''}`}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border-4 px-5 py-4 text-center shadow-inner"
        style={{
          background: 'var(--surface-alt)',
          borderColor: 'var(--surface-border)',
        }}
      >
        <p className="text-lg sm:text-xl font-bold" style={{ color: 'var(--ink-muted)' }}>
          {meaningTask.prompt}
        </p>
        <p className="text-3xl sm:text-4xl font-black font-display mt-1" style={{ color: 'var(--accent)' }}>
          {meaningTask.targetHighlight}
        </p>
      </div>

      {renderFeedback()}

      <div
        className="grid grid-cols-2 gap-3.5 sm:gap-4 w-full max-w-xl"
        dir="rtl"
        aria-label="מגש המשמעות"
      >
        {meaningOptions.map((opt) => {
          const isWrongPicked = wrongChoice === opt;
          const isRightSolved = isSolved && opt === meaningTask.answer;
          return (
            <button
              key={opt}
              type="button"
              disabled={isSolved}
              onClick={() => onPickChoice(opt)}
              className={`cookie-tile min-h-[76px] sm:min-h-[84px] px-4 py-3 rounded-3xl text-xl sm:text-2xl font-black font-display flex items-center justify-center text-center cursor-pointer disabled:cursor-default ${
                isRightSolved ? 'anim-bake-pop' : ''
              }`}
              style={
                isRightSolved
                  ? {
                      background: 'var(--mint-soft)',
                      borderColor: 'var(--mint)',
                      color: '#1B5E20',
                      boxShadow: '0 6px 0 var(--mint)',
                    }
                  : isWrongPicked
                    ? {
                        background: '#FFE4DC',
                        borderColor: '#D96B52',
                        color: '#802B19',
                        boxShadow: '0 4px 0 #D96B52',
                      }
                    : undefined
              }
            >
              {opt}
            </button>
          );
        })}
      </div>

      <div className="pt-1">{renderHintButton()}</div>
    </div>
  );
}

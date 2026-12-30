import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  Lock,
  RotateCcw,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_HEBREW_LETTERS_WITH_FINALS,
  formatParentReportText,
  getAccuracyPercent,
  getDisplayLabelForTask,
  getLetterMasteryLevel,
  getMasteryLabel,
  getRecommendations,
  getStrugglingWords,
  getTaskRelatedLetters,
  getTopWeakLetters,
} from '../game/analytics';
import { isFinalLetter } from '../game/hebrew';
import { bakerySpeech, type SpeechSupportInfo } from '../game/speech';
import type {
  FocusedPracticeConfig,
  MasteryLevel,
  PersistentProgress,
  ReadingSettings,
  WordTask,
} from '../game/types';

type DashboardTab = 'overview' | 'letters' | 'words' | 'settings';

interface ParentDashboardModalProps {
  progress: PersistentProgress;
  wordBank: readonly WordTask[];
  unlocked: boolean;
  onUnlock: () => void;
  onUpdateReadingSettings: (patch: Partial<ReadingSettings>) => void;
  onStartFocusedPractice: (config: FocusedPracticeConfig) => void;
  onResetLearningStats: () => void;
  onClose: () => void;
}

function getMasteryVisuals(level: MasteryLevel): {
  bg: string;
  border: string;
  text: string;
  badgeText: string;
} {
  switch (level) {
    case 'mastered':
      return {
        bg: '#EDF7EE',
        border: '#66BB6A',
        text: '#1B5E20',
        badgeText: 'שליטה טובה',
      };
    case 'progressing':
      return {
        bg: '#FFF8E1',
        border: '#E0B24C',
        text: '#6E4B00',
        badgeText: 'מתקדם',
      };
    case 'needs_practice':
      return {
        bg: '#FFF0EC',
        border: '#E07A62',
        text: '#8A2A15',
        badgeText: 'דורש תרגול',
      };
    case 'unpracticed':
      return {
        bg: 'var(--surface-alt)',
        border: 'var(--surface-border)',
        text: 'var(--ink-muted)',
        badgeText: 'טרם תורגל',
      };
  }
}

export function ParentDashboardModal({
  progress,
  wordBank,
  unlocked,
  onUnlock,
  onUpdateReadingSettings,
  onStartFocusedPractice,
  onResetLearningStats,
  onClose,
}: ParentDashboardModalProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [selectedLetter, setSelectedLetter] = useState<string>('ב');
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [speechSupport, setSpeechSupport] = useState<SpeechSupportInfo>(() =>
    bakerySpeech.getSupportInfo(progress.readingSettings.preferredVoiceURI),
  );

  // Simple math gate to prevent kids from accidentally resetting records
  const gateQuestion = useMemo(() => {
    const a = 4 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 6);
    return { a, b, answer: a + b };
  }, []);
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);

  const stats = progress.learningStats;
  const reading = progress.readingSettings;
  const speechOptions = useMemo(
    () => ({
      rate: reading.speechRate,
      preferredVoiceURI: reading.preferredVoiceURI,
      useNiqqudForTts: reading.useNiqqudForTts,
    }),
    [reading.preferredVoiceURI, reading.speechRate, reading.useNiqqudForTts],
  );

  useEffect(() => {
    if (!bakerySpeech.isSupported()) return;
    const refresh = () => setSpeechSupport(bakerySpeech.getSupportInfo(reading.preferredVoiceURI));
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
    };
  }, [reading.preferredVoiceURI]);

  const totalTaskAttempts =
    stats.taskTypes.letter_recognition.attempts +
    stats.taskTypes.spelling.attempts +
    stats.taskTypes.missing_letter.attempts +
    stats.taskTypes.meaning.attempts;
  const totalTaskCorrect =
    stats.taskTypes.letter_recognition.correct +
    stats.taskTypes.spelling.correct +
    stats.taskTypes.missing_letter.correct +
    stats.taskTypes.meaning.correct;
  const overallAccuracy = getAccuracyPercent(totalTaskCorrect, totalTaskAttempts);

  const weakLetters = useMemo(() => getTopWeakLetters(stats, 5), [stats]);
  const strugglingWords = useMemo(() => getStrugglingWords(stats, wordBank, 10), [stats, wordBank]);
  const recommendations = useMemo(() => getRecommendations(stats, wordBank), [stats, wordBank]);

  const masteredCount = useMemo(
    () =>
      ALL_HEBREW_LETTERS_WITH_FINALS.filter(
        (l) => getLetterMasteryLevel(stats.letters[l]) === 'mastered',
      ).length,
    [stats.letters],
  );
  const needsPracticeCount = useMemo(
    () =>
      ALL_HEBREW_LETTERS_WITH_FINALS.filter(
        (l) => getLetterMasteryLevel(stats.letters[l]) === 'needs_practice',
      ).length,
    [stats.letters],
  );

  const selectedLetterStat = stats.letters[selectedLetter];
  const selectedLetterLevel = getLetterMasteryLevel(selectedLetterStat);
  const selectedLetterWords = useMemo(() => {
    const matching = wordBank.filter((t) => getTaskRelatedLetters(t).includes(selectedLetter));
    const sameDiff = matching.filter((t) => t.difficulty === progress.lastDifficulty);
    const ordered = sameDiff.length >= 3 ? sameDiff : [...sameDiff, ...matching.filter((t) => t.difficulty !== progress.lastDifficulty)];
    return ordered.slice(0, 6);
  }, [progress.lastDifficulty, selectedLetter, wordBank]);
  const selectedLetterConfusions = useMemo(() => {
    if (!selectedLetterStat) return [];
    return Object.entries(selectedLetterStat.confusedWith).sort((a, b) => b[1] - a[1]);
  }, [selectedLetterStat]);

  const handleGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(gateInput.trim());
    if (gateInput.trim() === '' || !Number.isFinite(numeric)) {
      setGateError('נא להזין מספר כדי להמשיך.');
      return;
    }
    if (numeric === gateQuestion.answer) {
      setGateError(null);
      onUnlock();
      return;
    }
    setGateError('תשובה לא מדויקת — נסו שוב.');
  };

  const handleExportReport = () => {
    try {
      const content = formatParentReportText(progress, wordBank);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `word-bakery-report-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportNotice('הדוח הורד למחשב בהצלחה.');
      window.setTimeout(() => setExportNotice(null), 3000);
    } catch {
      setExportNotice('לא הצלחנו להוריד את הדוח בדפדפן זה.');
    }
  };

  const renderLevelIcon = (level: MasteryLevel) => {
    switch (level) {
      case 'mastered':
        return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'progressing':
        return <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'needs_practice':
        return <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
      case 'unpracticed':
        return <Circle className="w-3 h-3 shrink-0 opacity-60" aria-hidden="true" />;
    }
  };

  if (!unlocked) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="parent-gate-title"
        onClick={onClose}
      >
        <div
          className="anim-modal-in w-full max-w-sm rounded-3xl border-4 p-6 shadow-2xl flex flex-col gap-4"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--surface-border)',
            color: 'var(--ink)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 shrink-0" style={{ color: 'var(--sky-dark)' }} />
              <h2 id="parent-gate-title" className="text-xl font-extrabold font-display">
                אזור להורים ומורים
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגירה"
              className="w-9 h-9 rounded-full flex items-center justify-center border-2 tactile-btn cursor-pointer"
              style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            כדי למנוע שינוי או איפוס מקרי, ענו על תרגיל קצר כדי לפתוח את לוח המעקב והגדרות הקריאה:
          </p>

          <form onSubmit={handleGateSubmit} className="flex flex-col gap-3">
            <label
              htmlFor="parent-gate-input"
              className="text-center text-3xl font-black font-display tabular-nums py-2.5 rounded-2xl border-2"
              style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
              dir="ltr"
            >
              {gateQuestion.a} + {gateQuestion.b} = ?
            </label>

            <input
              id="parent-gate-input"
              type="number"
              inputMode="numeric"
              autoFocus
              value={gateInput}
              onChange={(e) => {
                setGateInput(e.target.value);
                setGateError(null);
              }}
              placeholder="הקלידו תשובה"
              className="w-full px-4 py-3 rounded-2xl border-2 text-center text-lg font-extrabold tabular-nums focus:outline-none focus:ring-2"
              style={{
                background: '#FFFFFF',
                borderColor: gateError ? '#D96B52' : 'var(--surface-border)',
                color: '#2F211C',
              }}
            />

            {gateError && (
              <p className="text-xs font-bold text-center" style={{ color: '#A33318' }} role="alert">
                {gateError}
              </p>
            )}

            <button
              type="submit"
              className="tactile-btn w-full py-3 rounded-2xl border-b-4 font-extrabold text-base cursor-pointer"
              style={{
                background: 'var(--sky-dark)',
                borderColor: '#19668E',
                color: '#FFFFFF',
              }}
            >
              כניסה ללוח ההורים
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: DashboardTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'סקירה כללית', icon: BarChart3 },
    { id: 'letters', label: 'מפת אותיות', icon: BookOpen },
    { id: 'words', label: 'מילים מאתגרות', icon: Target },
    { id: 'settings', label: 'הגדרות ונתונים', icon: Settings },
  ];

  const taskTypeRows = [
    { key: 'letter_recognition' as const, label: 'היכרות ושיום אותיות', stat: stats.taskTypes.letter_recognition },
    { key: 'spelling' as const, label: 'איות והרכבת מילים', stat: stats.taskTypes.spelling },
    { key: 'missing_letter' as const, label: 'אות פותחת וחסרה', stat: stats.taskTypes.missing_letter },
    { key: 'meaning' as const, label: 'חרוזים ומשמעות', stat: stats.taskTypes.meaning },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-dashboard-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-3xl border-4 overflow-hidden shadow-2xl"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--surface-border)',
          color: 'var(--ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b-2 shrink-0"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
        >
          <div className="min-w-0">
            <h2 id="parent-dashboard-title" className="text-xl sm:text-2xl font-extrabold font-display">
              לוח הורים ומורים
            </h2>
            <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              מעקב קריאה ואיות · נשמר 100% מקומית בדפדפן זה
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגירת לוח הורים ומורים"
            className="w-10 h-10 rounded-full flex items-center justify-center border-2 tactile-btn cursor-pointer shrink-0"
            style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Navigation Tabs */}
        <div
          role="tablist"
          aria-label="חלקי לוח הורים ומורים"
          className="flex items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b overflow-x-auto shrink-0"
          style={{ borderColor: 'var(--surface-border)', background: 'var(--surface)' }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={
                  active
                    ? { background: 'var(--sky-dark)', color: '#FFFFFF' }
                    : { background: 'var(--surface-alt)', color: 'var(--ink)' }
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              {/* Clean unboxed KPI row separated by hairline dividers */}
              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    סך ניסיונות שנמדדו
                  </div>
                  <div className="text-3xl font-black font-display tabular-nums mt-1">
                    {totalTaskAttempts}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    דיוק כללי
                  </div>
                  <div className="text-3xl font-black font-display tabular-nums mt-1">
                    {totalTaskAttempts > 0 ? `${overallAccuracy}%` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    אותיות בשליטה טובה
                  </div>
                  <div className="text-3xl font-black font-display tabular-nums mt-1">
                    <span dir="ltr" className="inline-block">
                      <span>{masteredCount}</span>
                      <span className="text-sm font-bold opacity-60"> / {ALL_HEBREW_LETTERS_WITH_FINALS.length}</span>
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    טעויות באותיות סופיות
                  </div>
                  <div className="text-3xl font-black font-display tabular-nums mt-1">
                    {stats.finalLetterErrors}
                  </div>
                </div>
              </div>

              {/* Actionable Recommendations */}
              <section className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold font-display">כדאי לתרגל עכשיו</h3>
                  <span className="text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    {needsPracticeCount > 0
                      ? `${needsPracticeCount} אותיות סומנו כדורשות תרגול`
                      : 'בחירת תרגול רגוע ללא טיימר'}
                  </span>
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--surface-border)' }}>
                  {recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3.5 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{ borderColor: 'var(--surface-border)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-base font-extrabold font-display">{rec.title}</div>
                        <p className="text-xs sm:text-sm mt-0.5 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                          {rec.detail}
                        </p>
                      </div>

                      {rec.letters.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onStartFocusedPractice({
                              letters: rec.letters,
                              wordIds: rec.wordIds,
                              label: rec.letters.slice(0, 4).join(' · '),
                            });
                          }}
                          className="tactile-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl border-b-4 font-extrabold text-sm cursor-pointer whitespace-nowrap shrink-0"
                          style={{
                            background: 'var(--accent)',
                            borderColor: 'var(--accent-dark)',
                            color: '#FFFFFF',
                          }}
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>התחילו תרגול ממוקד</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Recent Sessions */}
              <section
                className="pt-4 border-t flex flex-col gap-2.5"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                <h3 className="text-base font-extrabold font-display">מפגשים אחרונים</h3>
                {stats.sessions.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
                    עדיין לא הסתיימו מפגשים שמורים. אחרי סיבוב משחק תוכלו לראות כאן את היסטוריית ההתקדמות.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right">
                      <thead>
                        <tr
                          className="border-b text-xs font-bold"
                          style={{ borderColor: 'var(--surface-border)', color: 'var(--ink-muted)' }}
                        >
                          <th className="py-2 pl-3">תאריך</th>
                          <th className="py-2 pl-3">רמה ומצב</th>
                          <th className="py-2 pl-3">נפתרו</th>
                          <th className="py-2">דיוק</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.sessions.slice(0, 5).map((s, idx) => (
                          <tr
                            key={`${s.date}-${idx}`}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--surface-border)' }}
                          >
                            <td className="py-2 pl-3 tabular-nums whitespace-nowrap">
                              {new Date(s.date).toLocaleDateString('he-IL')}
                            </td>
                            <td className="py-2 pl-3 whitespace-nowrap">
                              {s.difficulty === 'letters'
                                ? 'אותיות'
                                : s.difficulty === 'easy'
                                  ? 'קלה'
                                  : s.difficulty === 'medium'
                                    ? 'בינונית'
                                    : 'מאתגרת'}
                              {' · '}
                              {s.mode === 'speed' ? 'משמרת מהירה' : s.mode === 'duo' ? 'דו-קרב' : 'רגוע'}
                              {s.focusedLetters && s.focusedLetters.length > 0 ? ' (ממוקד)' : ''}
                            </td>
                            <td className="py-2 pl-3 font-bold tabular-nums">{s.solved}</td>
                            <td className="py-2 font-bold tabular-nums">
                              {getAccuracyPercent(s.solved, s.attempts)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* LETTER MAP TAB */}
          {activeTab === 'letters' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold" style={{ color: 'var(--ink-muted)' }}>
                  לחצו על אות כדי לראות מילים, בלבולים נפוצים ולהתחיל תרגול אישי.
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold" style={{ color: 'var(--ink-muted)' }}>
                  <span className="inline-flex items-center gap-1" style={{ color: '#1B5E20' }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> שליטה טובה
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: '#6E4B00' }}>
                    <TrendingUp className="w-3.5 h-3.5" /> מתקדם
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: '#8A2A15' }}>
                    <AlertCircle className="w-3.5 h-3.5" /> דורש תרגול
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-9 gap-2" dir="rtl" aria-label="מפת אותיות האלף-בית והאותיות הסופיות">
                {ALL_HEBREW_LETTERS_WITH_FINALS.map((letter) => {
                  const st = stats.letters[letter];
                  const level = getLetterMasteryLevel(st);
                  const vis = getMasteryVisuals(level);
                  const isSelected = selectedLetter === letter;
                  const acc = st ? getAccuracyPercent(st.correct, st.attempts) : null;

                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setSelectedLetter(letter)}
                      aria-pressed={isSelected}
                      aria-label={`אות ${letter} - ${getMasteryLabel(level)}${st ? `, ${acc}% דיוק` : ''}`}
                      className="min-h-[68px] p-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 transition-transform cursor-pointer hover:-translate-y-0.5"
                      style={{
                        background: vis.bg,
                        borderColor: isSelected ? 'var(--sky-dark)' : vis.border,
                        color: vis.text,
                        boxShadow: isSelected ? '0 0 0 2px var(--sky-dark)' : undefined,
                      }}
                    >
                      <span className="text-2xl font-black font-display leading-none">{letter}</span>
                      <span className="text-[11px] font-bold tabular-nums leading-tight flex items-center gap-0.5">
                        {renderLevelIcon(level)}
                        <span>{acc !== null ? `${acc}%` : '—'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Letter Detail Panel */}
              <div
                className="pt-4 border-t flex flex-col gap-3"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-3xl font-black font-display shrink-0"
                      style={{
                        background: getMasteryVisuals(selectedLetterLevel).bg,
                        borderColor: getMasteryVisuals(selectedLetterLevel).border,
                        color: getMasteryVisuals(selectedLetterLevel).text,
                      }}
                    >
                      {selectedLetter}
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold font-display">
                        אות &quot;{selectedLetter}&quot;
                        {isFinalLetter(selectedLetter) ? ' (אות סופית)' : ''}
                      </h3>
                      <p className="text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                        {getMasteryLabel(selectedLetterLevel)}
                        {' · '}
                        {selectedLetterStat
                          ? `${selectedLetterStat.correct} הצלחות מתוך ${selectedLetterStat.attempts} ניסיונות`
                          : 'עדיין לא נמדדו ניסיונות לאות זו'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => bakerySpeech.speakLetter(selectedLetter, speechOptions)}
                      className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 font-bold text-sm cursor-pointer whitespace-nowrap"
                      style={{
                        background: 'var(--surface-alt)',
                        borderColor: 'var(--surface-border)',
                        color: 'var(--ink)',
                      }}
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>שמיעת האות</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onStartFocusedPractice({
                          letters: [selectedLetter],
                          label: `אות ${selectedLetter}`,
                        })
                      }
                      className="tactile-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-b-4 font-extrabold text-sm cursor-pointer whitespace-nowrap"
                      style={{
                        background: 'var(--sky-dark)',
                        borderColor: '#19668E',
                        color: '#FFFFFF',
                      }}
                    >
                      <Target className="w-4 h-4" />
                      <span>תרגלו אות זו</span>
                    </button>
                  </div>
                </div>

                {selectedLetterConfusions.length > 0 && (
                  <p className="text-sm font-semibold" style={{ color: '#8A2A15' }}>
                    בלבולים שנרשמו לאות זו:{' '}
                    {selectedLetterConfusions
                      .map(([ch, count]) => `"${ch}" (${count})`)
                      .join(' · ')}
                  </p>
                )}

                {selectedLetterWords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold" style={{ color: 'var(--ink-muted)' }}>
                      מילים לתרגול עם &quot;{selectedLetter}&quot;:
                    </span>
                    {selectedLetterWords.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => bakerySpeech.speak(getDisplayLabelForTask(w), speechOptions)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-bold cursor-pointer hover:opacity-85"
                        style={{
                          background: 'var(--surface-alt)',
                          borderColor: 'var(--surface-border)',
                          color: 'var(--ink)',
                        }}
                      >
                        <Volume2 className="w-3.5 h-3.5 opacity-75 shrink-0" />
                        <span>{getDisplayLabelForTask(w)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STRUGGLING WORDS & SKILLS TAB */}
          {activeTab === 'words' && (
            <div className="flex flex-col gap-6">
              {/* Task Type Accuracy Breakdown */}
              <section className="flex flex-col gap-3">
                <h3 className="text-lg font-extrabold font-display">שליטה לפי סוג משימה</h3>
                <div className="flex flex-col gap-3">
                  {taskTypeRows.map((row) => {
                    const acc = getAccuracyPercent(row.stat.correct, row.stat.attempts);
                    return (
                      <div key={row.key} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-sm font-bold">
                          <span>{row.label}</span>
                          <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                            {row.stat.attempts > 0
                              ? `${acc}% · ${row.stat.correct}/${row.stat.attempts}`
                              : 'טרם תורגל'}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full overflow-hidden bg-black/10">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${row.stat.attempts > 0 ? acc : 0}%`,
                              background:
                                row.stat.attempts === 0
                                  ? 'transparent'
                                  : acc >= 80
                                    ? '#4CAF50'
                                    : acc >= 60
                                      ? '#E0B24C'
                                      : '#E07A62',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Most Missed Words */}
              <section
                className="pt-4 border-t flex flex-col gap-3"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold font-display">מילים שדורשות חיזוק</h3>
                  {strugglingWords.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartFocusedPractice({
                          letters: weakLetters.slice(0, 3).map((w) => w.letter),
                          wordIds: strugglingWords.slice(0, 6).map((w) => w.task.id),
                          label: 'מילים מאתגרות',
                        })
                      }
                      className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-b-4 font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                      style={{
                        background: 'var(--accent)',
                        borderColor: 'var(--accent-dark)',
                        color: '#FFFFFF',
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>תרגול ממוקד במילים אלו</span>
                    </button>
                  )}
                </div>

                {strugglingWords.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
                    אין כרגע מילים עם טעויות חוזרות — כל הכבוד!
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right">
                      <thead>
                        <tr
                          className="border-b text-xs font-bold"
                          style={{ borderColor: 'var(--surface-border)', color: 'var(--ink-muted)' }}
                        >
                          <th className="py-2 pl-3">מילה / משימה</th>
                          <th className="py-2 pl-3">סוג</th>
                          <th className="py-2 pl-3">טעויות</th>
                          <th className="py-2 pl-3">דיוק</th>
                          <th className="py-2 text-left">הקראה</th>
                        </tr>
                      </thead>
                      <tbody>
                        {strugglingWords.map((item) => (
                          <tr
                            key={item.task.id}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--surface-border)' }}
                          >
                            <td className="py-2.5 pl-3 font-extrabold font-display text-base">
                              {getDisplayLabelForTask(item.task)}
                            </td>
                            <td className="py-2.5 pl-3 text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
                              {item.task.categoryLabel}
                            </td>
                            <td className="py-2.5 pl-3 font-bold tabular-nums" style={{ color: '#8A2A15' }}>
                              {item.stat.errors}
                            </td>
                            <td className="py-2.5 pl-3 font-bold tabular-nums">
                              {item.accuracy}% ({item.stat.correct}/{item.stat.attempts})
                            </td>
                            <td className="py-2.5 text-left">
                              <button
                                type="button"
                                onClick={() =>
                                  bakerySpeech.speak(getDisplayLabelForTask(item.task), speechOptions)
                                }
                                aria-label={`השמעת ${getDisplayLabelForTask(item.task)}`}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border-2 cursor-pointer"
                                style={{
                                  background: 'var(--surface-alt)',
                                  borderColor: 'var(--surface-border)',
                                }}
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* SETTINGS & DATA TAB */}
          {activeTab === 'settings' && (
            <div className="flex flex-col gap-5">
              {/* Voice engine compatibility note */}
              <div
                className="pb-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                <div>
                  <h3 className="text-base font-extrabold font-display">הקראה קולית בדפדפן (אותיות ורמה קלה בלבד)</h3>
                  <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    {!speechSupport.supported
                      ? 'הדפדפן הנוכחי אינו תומך בהקראה קולית. המשחק ממשיך לעבוד כרגיל.'
                      : speechSupport.hasHebrewVoice
                        ? `קול עברי נבחר: ${speechSupport.voiceName} (${speechSupport.hebrewVoices.length} קולות עבריים זמינים).`
                        : 'לא נמצא קול עברי מותקן במכשיר זה — עדיין ניתן לנסות השמעה או להוסיף קול עברית בהגדרות המכשיר.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    bakerySpeech.speak(
                      'שָׁלוֹם! דֹּב מָתוֹק אוֹהֵב בַּיִת, שֶׁמֶשׁ וּבֹקֶר טוֹב.',
                      speechOptions,
                    )
                  }
                  disabled={!speechSupport.supported}
                  className="tactile-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border-2 font-bold text-sm cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
                  style={{
                    background: 'var(--surface-alt)',
                    borderColor: 'var(--surface-border)',
                    color: 'var(--ink)',
                  }}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>בדקו את הקול</span>
                </button>
              </div>

              {/* Toggles list */}
              <div className="divide-y" style={{ borderColor: 'var(--surface-border)' }}>
                {[
                  {
                    key: 'voiceEnabled' as const,
                    title: 'הפעלת הקראה קולית במשחק',
                    desc: 'מאפשר ללחוץ על כפתור הרמקול כדי לשמוע הזמנות ומילים.',
                    value: reading.voiceEnabled,
                  },
                  {
                    key: 'autoReadOrders' as const,
                    title: 'הקראה אוטומטית של כל הזמנה חדשה',
                    desc: 'מקריא מיד את המשימה עם הגעת הלקוח (מומלץ לכיתות א׳–ב׳).',
                    value: reading.autoReadOrders,
                  },
                  {
                    key: 'readLettersOnTap' as const,
                    title: 'השמעת שם האות בעת לחיצה',
                    desc: 'משמיע את שם כל אות עברית כשבוחרים עוגיית אות במגש האיות.',
                    value: reading.readLettersOnTap,
                  },
                  {
                    key: 'showSyllablesHelper' as const,
                    title: 'כפתור חלוקה להברות ברמה קלה',
                    desc: 'מאפשר להציג פירוק מנוקד להברות (למשל: בַּ · יִת, שָׁ · לוֹם).',
                    value: reading.showSyllablesHelper,
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="py-3.5 flex items-center justify-between gap-4 cursor-pointer"
                    style={{ borderColor: 'var(--surface-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-extrabold">{item.title}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                        {item.desc}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.value}
                      onChange={(e) => onUpdateReadingSettings({ [item.key]: e.target.checked })}
                      className="w-5 h-5 accent-sky-600 shrink-0 cursor-pointer"
                    />
                  </label>
                ))}

                {/* Voice Picker Dropdown */}
                {speechSupport.hebrewVoices.length > 0 && (
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label htmlFor="hebrew-voice-select" className="text-sm sm:text-base font-extrabold block">
                        בחירת קול עברי
                      </label>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                        אם קול אחד נשמע רובוטי, נסו לבחור קול אחר המותקן במכשיר וללחוץ על &quot;בדקו את הקול&quot;.
                      </div>
                    </div>
                    <select
                      id="hebrew-voice-select"
                      value={reading.preferredVoiceURI}
                      onChange={(e) => onUpdateReadingSettings({ preferredVoiceURI: e.target.value })}
                      className="px-3 py-2 rounded-xl border-2 text-sm font-bold cursor-pointer max-w-[260px]"
                      style={{
                        background: 'var(--surface-alt)',
                        borderColor: 'var(--surface-border)',
                        color: 'var(--ink)',
                      }}
                    >
                      <option value="">בחירה אוטומטית (מומלץ)</option>
                      {speechSupport.hebrewVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.localService ? 'מקומי' : 'רשת'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Pronunciation Mode Selector (Ktiv Male vs Niqqud) */}
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm sm:text-base font-extrabold">אופן הגיית מילים</div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                      &quot;כתיב מלא מתוקן&quot; מתקן מילים כמו דוב/בוקר לרוב הדפדפנים. בחלק מהקולות החדשים &quot;כולל ניקוד&quot; מדויק יותר.
                    </div>
                  </div>
                  <div
                    className="inline-flex p-1 rounded-xl border shrink-0"
                    style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateReadingSettings({ useNiqqudForTts: false })}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      style={
                        !reading.useNiqqudForTts
                          ? { background: 'var(--sky-dark)', color: '#FFFFFF' }
                          : { color: 'var(--ink)' }
                      }
                    >
                      כתיב מלא מתוקן
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateReadingSettings({ useNiqqudForTts: true })}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      style={
                        reading.useNiqqudForTts
                          ? { background: 'var(--sky-dark)', color: '#FFFFFF' }
                          : { color: 'var(--ink)' }
                      }
                    >
                      כולל ניקוד
                    </button>
                  </div>
                </div>

                {/* Speech Rate Selector */}
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm sm:text-base font-extrabold">קצב הקראה</div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                      קצב איטי עוזר לילדים מתחילים לזהות כל הברה בצורה ברורה.
                    </div>
                  </div>
                  <div
                    className="inline-flex p-1 rounded-xl border shrink-0"
                    style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateReadingSettings({ speechRate: 'slow' })}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      style={
                        reading.speechRate === 'slow'
                          ? { background: 'var(--sky-dark)', color: '#FFFFFF' }
                          : { color: 'var(--ink)' }
                      }
                    >
                      איטי וברור
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateReadingSettings({ speechRate: 'normal' })}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      style={
                        reading.speechRate === 'normal'
                          ? { background: 'var(--sky-dark)', color: '#FFFFFF' }
                          : { color: 'var(--ink)' }
                      }
                    >
                      רגיל
                    </button>
                  </div>
                </div>
              </div>

              {/* Export & Reset */}
              <div
                className="pt-4 border-t flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportReport}
                    className="tactile-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 font-bold text-sm cursor-pointer whitespace-nowrap"
                    style={{
                      background: 'var(--surface-alt)',
                      borderColor: 'var(--surface-border)',
                      color: 'var(--ink)',
                    }}
                  >
                    <Download className="w-4 h-4" />
                    <span>הורדת דוח התקדמות</span>
                  </button>
                  {exportNotice && (
                    <span className="text-xs font-bold" style={{ color: '#1B5E20' }} role="status">
                      {exportNotice}
                    </span>
                  )}
                </div>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 font-bold text-xs cursor-pointer whitespace-nowrap"
                    style={{
                      borderColor: '#E07A62',
                      color: '#8A2A15',
                      background: 'transparent',
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>איפוס נתוני למידה</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold" style={{ color: '#8A2A15' }}>
                      לאפס את מעקב האותיות?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetLearningStats();
                        setConfirmReset(false);
                      }}
                      className="px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer"
                      style={{ background: '#C62828', color: '#FFFFFF' }}
                    >
                      כן, אפסו
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1.5 rounded-xl border font-bold text-xs cursor-pointer"
                      style={{ borderColor: 'var(--surface-border)', color: 'var(--ink)' }}
                    >
                      ביטול
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

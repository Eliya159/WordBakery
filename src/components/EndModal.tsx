import { GraduationCap, Home, Play, RotateCcw, ShoppingBag, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, DIFFICULTY_META } from '../game/rules';
import type { DuoSummary, RoundSummary } from '../game/types';
import { CoinIcon, GoldenCookieMedal } from './BakeryIcons';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenShop: () => void;
  onOpenParents: () => void;
  onGoHome: () => void;
}

export function PauseModal({ onResume, onRestart, onOpenShop, onOpenParents, onGoHome }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div
        className="anim-modal-in w-full max-w-sm rounded-3xl border-4 p-6 text-center shadow-2xl flex flex-col gap-3"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--surface-border)',
          color: 'var(--ink)',
        }}
      >
        <h2 id="pause-title" className="text-3xl font-black font-display mb-1">
          הפסקה קצרה ☕
        </h2>
        <button
          type="button"
          onClick={onResume}
          className="tactile-btn w-full py-3 rounded-2xl border-b-4 font-extrabold text-lg flex items-center justify-center gap-2 cursor-pointer"
          style={{ background: 'var(--accent)', borderColor: 'var(--accent-dark)', color: '#FFF' }}
        >
          <Play className="w-5 h-5" />
          <span>המשיכו לאפות</span>
        </button>
        <button
          type="button"
          onClick={onOpenShop}
          className="tactile-btn w-full py-3 rounded-2xl border-2 border-b-4 font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          style={{ background: 'var(--butter)', borderColor: 'var(--butter-dark)', color: '#4E342E' }}
        >
          <ShoppingBag className="w-5 h-5" />
          <span>חנות המאפייה</span>
        </button>
        <button
          type="button"
          onClick={onOpenParents}
          className="tactile-btn w-full py-3 rounded-2xl border-2 border-b-4 font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--sky-dark)', color: 'var(--ink)' }}
        >
          <GraduationCap className="w-5 h-5" style={{ color: 'var(--sky-dark)' }} />
          <span>לוח הורים ומורים</span>
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="tactile-btn w-full py-3 rounded-2xl border-2 border-b-4 font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)', color: 'var(--ink)' }}
        >
          <RotateCcw className="w-5 h-5" />
          <span>התחילו מחדש</span>
        </button>
        <button
          type="button"
          onClick={onGoHome}
          className="tactile-btn w-full py-2.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          style={{ color: 'var(--ink-muted)' }}
        >
          <Home className="w-4 h-4" />
          <span>חזרה למסך הפתיחה</span>
        </button>
      </div>
    </div>
  );
}

interface SummaryModalProps {
  summary: RoundSummary;
  onPlayAgain: () => void;
  onGoHome: () => void;
  onOpenShop: () => void;
}

export function SummaryModal({ summary, onPlayAgain, onGoHome, onOpenShop }: SummaryModalProps) {
  const diffMeta = DIFFICULTY_META[summary.difficulty];
  const unlockedDefs = ACHIEVEMENTS.filter((a) => summary.newlyUnlockedAchievements.includes(a.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-title"
    >
      <div
        className="anim-modal-in w-full max-w-md rounded-3xl border-4 p-6 text-center shadow-2xl flex flex-col gap-4 max-h-[92dvh] overflow-y-auto"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--butter-dark)',
          color: 'var(--ink)',
        }}
      >
        <div className="flex flex-col items-center gap-1">
          <Trophy className="w-12 h-12" style={{ color: 'var(--butter-dark)' }} />
          <h2 id="summary-title" className="text-3xl font-black font-display">
            {summary.mode === 'speed' ? 'המשמרת הסתיימה!' : 'סיכום האפייה'}
          </h2>
          <p className="text-sm font-bold" style={{ color: 'var(--ink-muted)' }}>
            {diffMeta.label} ({diffMeta.grades})
            {summary.isNewBest && ' · שיא חדש! 🎉'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div
            className="p-3 rounded-2xl border-2"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
          >
            <div className="text-xs font-bold" style={{ color: 'var(--ink-muted)' }}>
              ניקוד
            </div>
            <div className="text-2xl font-black font-display tabular-nums">{summary.score}</div>
          </div>
          <div
            className="p-3 rounded-2xl border-2"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
          >
            <div className="text-xs font-bold" style={{ color: 'var(--ink-muted)' }}>
              מטבעות שנאספו
            </div>
            <div className="text-2xl font-black font-display tabular-nums flex items-center justify-center gap-1">
              <CoinIcon className="w-5 h-5" />
              <span>+{summary.coinsEarned}</span>
            </div>
          </div>
          <div
            className="p-3 rounded-2xl border-2"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
          >
            <div className="text-xs font-bold" style={{ color: 'var(--ink-muted)' }}>
              עוגיות שנאפו
            </div>
            <div className="text-2xl font-black font-display tabular-nums">{summary.wordsSolved}</div>
          </div>
          <div
            className="p-3 rounded-2xl border-2"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
          >
            <div className="text-xs font-bold" style={{ color: 'var(--ink-muted)' }}>
              שיא רצף
            </div>
            <div className="text-2xl font-black font-display tabular-nums">{summary.bestCombo}</div>
          </div>
        </div>

        {unlockedDefs.length > 0 && (
          <div
            className="p-3 rounded-2xl border-2 flex flex-col items-center gap-2"
            style={{ background: '#FFF9DF', borderColor: 'var(--butter-dark)' }}
          >
            <div className="text-xs font-extrabold" style={{ color: '#785000' }}>
              מדליות זהב חדשות שנפתחו!
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {unlockedDefs.map((ach) => (
                <div key={ach.id} className="flex items-center gap-1.5 text-sm font-bold">
                  <GoldenCookieMedal unlocked accent={ach.accent} className="w-9 h-9" />
                  <span>{ach.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="tactile-btn w-full py-3.5 rounded-2xl border-b-4 font-black text-xl flex items-center justify-center gap-2 cursor-pointer"
            style={{ background: 'var(--accent)', borderColor: 'var(--accent-dark)', color: '#FFF' }}
          >
            <RotateCcw className="w-5 h-5" />
            <span>שחקו שוב!</span>
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenShop}
              className="tactile-btn py-2.5 rounded-2xl border-2 border-b-4 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ background: 'var(--butter)', borderColor: 'var(--butter-dark)', color: '#4E342E' }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>חנות</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="tactile-btn py-2.5 rounded-2xl border-2 border-b-4 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)', color: 'var(--ink)' }}
            >
              <Home className="w-4 h-4" />
              <span>מסך פתיחה</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DuoSummaryModalProps {
  summary: DuoSummary;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export function DuoSummaryModal({ summary, onPlayAgain, onGoHome }: DuoSummaryModalProps) {
  const diffMeta = DIFFICULTY_META[summary.difficulty];
  const heading =
    summary.winner === 'p1'
      ? 'שחקן 1 ניצח! 🏆'
      : summary.winner === 'p2'
        ? 'שחקן 2 ניצח! 🏆'
        : 'תיקו מתוק! 🤝';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duo-summary-title"
    >
      <div
        className="anim-modal-in w-full max-w-md rounded-3xl border-4 p-6 text-center shadow-2xl flex flex-col gap-4"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--butter-dark)',
          color: 'var(--ink)',
        }}
      >
        <div className="flex flex-col items-center gap-1">
          <Trophy className="w-12 h-12" style={{ color: 'var(--butter-dark)' }} />
          <h2 id="duo-summary-title" className="text-3xl font-black font-display">
            {heading}
          </h2>
          <p className="text-sm font-bold" style={{ color: 'var(--ink-muted)' }}>
            דו-קרב מאפייה · {diffMeta.label} ({diffMeta.grades})
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div
            className="p-4 rounded-2xl border-3"
            style={{
              background: '#EEF8FF',
              borderColor: '#0288D1',
              color: '#01579B',
            }}
          >
            <div className="text-sm font-extrabold">שחקן 1</div>
            <div className="text-4xl font-black font-display tabular-nums mt-1">{summary.p1Score}</div>
            <div className="text-xs font-bold opacity-80">סיבובים</div>
          </div>

          <div
            className="p-4 rounded-2xl border-3"
            style={{
              background: '#FFF1F6',
              borderColor: '#D81B60',
              color: '#9C1245',
            }}
          >
            <div className="text-sm font-extrabold">שחקן 2</div>
            <div className="text-4xl font-black font-display tabular-nums mt-1">{summary.p2Score}</div>
            <div className="text-xs font-bold opacity-80">סיבובים</div>
          </div>
        </div>

        <div
          className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-2xl border-2 mx-auto font-extrabold text-sm tabular-nums"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--butter-dark)' }}
        >
          <CoinIcon className="w-5 h-5" />
          <span>+{summary.coinsBonus} מטבעות לקופת המאפייה!</span>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="tactile-btn w-full py-3.5 rounded-2xl border-b-4 font-black text-xl flex items-center justify-center gap-2 cursor-pointer"
            style={{ background: '#0288D1', borderColor: '#01579B', color: '#FFF' }}
          >
            <RotateCcw className="w-5 h-5" />
            <span>משחק חוזר!</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="tactile-btn w-full py-2.5 rounded-2xl border-2 border-b-4 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)', color: 'var(--ink)' }}
          >
            <Home className="w-4 h-4" />
            <span>חזרה למסך הפתיחה</span>
          </button>
        </div>
      </div>
    </div>
  );
}

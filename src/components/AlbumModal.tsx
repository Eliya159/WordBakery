import { Award, X } from 'lucide-react';
import { ACHIEVEMENTS, getAchievementProgressValue } from '../game/rules';
import type { PersistentProgress } from '../game/types';
import { GoldenCookieMedal } from './BakeryIcons';

interface AlbumModalProps {
  progress: PersistentProgress;
  onClose: () => void;
}

export function AlbumModal({ progress, onClose }: AlbumModalProps) {
  const unlockedCount = progress.unlockedAchievements.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="album-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-3xl border-4 overflow-hidden shadow-2xl"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--surface-border)',
          color: 'var(--ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-4 px-6 py-4 border-b-2"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
        >
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6" style={{ color: 'var(--butter-dark)' }} />
            <div>
              <h2 id="album-title" className="text-2xl font-extrabold font-display">
                אלבום עוגיות הזהב
              </h2>
              <p className="text-xs font-bold tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                נפתחו {unlockedCount} מתוך {ACHIEVEMENTS.length} מדליות
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגירת אלבום עוגיות הזהב"
            className="w-10 h-10 rounded-full flex items-center justify-center border-2 tactile-btn cursor-pointer"
            style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = progress.unlockedAchievements.includes(ach.id);
            const current = Math.min(ach.target, getAchievementProgressValue(ach, progress));
            const pct = Math.round((current / ach.target) * 100);

            return (
              <div
                key={ach.id}
                className="flex items-center gap-4 p-4 rounded-2xl border-2"
                style={{
                  background: isUnlocked ? 'var(--surface)' : 'var(--surface-alt)',
                  borderColor: isUnlocked ? ach.accent : 'var(--surface-border)',
                  opacity: isUnlocked ? 1 : 0.88,
                }}
              >
                <GoldenCookieMedal unlocked={isUnlocked} accent={ach.accent} className="w-14 h-14 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold font-display leading-snug">{ach.title}</h3>
                    <span
                      className="text-xs font-bold tabular-nums shrink-0"
                      style={{ color: isUnlocked ? ach.accent : 'var(--ink-muted)' }}
                    >
                      {isUnlocked ? 'הושג!' : `${current}/${ach.target}`}
                    </span>
                  </div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    {ach.description}
                  </p>
                  <div className="mt-2 h-2 rounded-full overflow-hidden bg-black/10">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, background: isUnlocked ? ach.accent : '#B0A490' }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

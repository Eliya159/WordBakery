import { useState } from 'react';
import { Check, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  THEMES,
  UPGRADES,
  getUpgradeCost,
} from '../game/rules';
import type { PersistentProgress, ThemeId, UpgradeId } from '../game/types';
import { CoinIcon, UpgradeIcon } from './BakeryIcons';

interface ShopModalProps {
  progress: PersistentProgress;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectTheme: (id: ThemeId) => void;
  onClose: () => void;
}

export function ShopModal({
  progress,
  onBuyUpgrade,
  onSelectTheme,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<'upgrades' | 'themes'>('upgrades');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-title"
      onClick={onClose}
    >
      <div
        className="anim-modal-in w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-3xl border-4 overflow-hidden shadow-2xl"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--surface-border)',
          color: 'var(--ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 px-6 py-4 border-b-2"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--surface-border)' }}
        >
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            <h2 id="shop-title" className="text-2xl font-extrabold font-display">
              חנות המאפייה
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 font-extrabold tabular-nums text-lg"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--butter-dark)',
              }}
              aria-label={`יש לך ${progress.coins} מטבעות`}
            >
              <CoinIcon className="w-5 h-5" />
              <span>{progress.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגירת חנות המאפייה"
              className="w-10 h-10 rounded-full flex items-center justify-center border-2 tactile-btn cursor-pointer"
              style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4">
          <div
            className="inline-flex p-1 rounded-2xl gap-1 w-full sm:w-auto"
            style={{ background: 'var(--surface-alt)' }}
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upgrades'}
              onClick={() => setTab('upgrades')}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
              style={
                tab === 'upgrades'
                  ? {
                      background: 'var(--surface)',
                      color: 'var(--ink)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                    }
                  : { color: 'var(--ink-muted)' }
              }
            >
              שדרוגים למאפייה
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'themes'}
              onClick={() => setTab('themes')}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
              style={
                tab === 'themes'
                  ? {
                      background: 'var(--surface)',
                      color: 'var(--ink)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                    }
                  : { color: 'var(--ink-muted)' }
              }
            >
              עיצובי מאפייה
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {tab === 'upgrades' ? (
            <div className="grid grid-cols-1 gap-4">
              {UPGRADES.map((upgrade) => {
                const level = progress.upgrades[upgrade.id];
                const isMax = level >= upgrade.maxLevel;
                const cost = getUpgradeCost(upgrade.id, level);
                const canAfford = progress.coins >= cost;

                return (
                  <div
                    key={upgrade.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border-2"
                    style={{
                      background: 'var(--surface-alt)',
                      borderColor: 'var(--surface-border)',
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-2"
                        style={{
                          background: 'var(--surface)',
                          borderColor: 'var(--surface-border)',
                        }}
                      >
                        <UpgradeIcon id={upgrade.id} className="w-11 h-11" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-extrabold font-display">{upgrade.name}</h3>
                          <span
                            className="text-xs font-bold tabular-nums"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            רמה {level} / {upgrade.maxLevel}
                          </span>
                        </div>
                        <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                          {upgrade.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onBuyUpgrade(upgrade.id)}
                      className="tactile-btn shrink-0 px-5 py-2.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 border-b-4 min-h-[44px] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap"
                      style={
                        isMax
                          ? {
                              background: 'var(--mint-soft)',
                              color: 'var(--mint)',
                              borderColor: 'var(--mint)',
                            }
                          : canAfford
                            ? {
                                background: 'var(--accent)',
                                color: '#FFFFFF',
                                borderColor: 'var(--accent-dark)',
                              }
                            : {
                                background: '#E5DDD0',
                                color: '#6E5E4F',
                                borderColor: '#C5B8A5',
                              }
                      }
                    >
                      {isMax ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>ברמה מלאה</span>
                        </>
                      ) : (
                        <>
                          <CoinIcon className="w-4 h-4" />
                          <span className="tabular-nums">{cost}</span>
                          <span>קנייה</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {THEMES.map((theme) => {
                const unlocked = progress.unlockedThemes.includes(theme.id);
                const active = progress.activeTheme === theme.id;
                const canAfford = progress.coins >= theme.cost;

                return (
                  <div
                    key={theme.id}
                    className="flex flex-col justify-between gap-4 p-4 rounded-2xl border-2"
                    style={{
                      background: 'var(--surface-alt)',
                      borderColor: active ? 'var(--accent)' : 'var(--surface-border)',
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        {theme.swatches.map((color, idx) => (
                          <span
                            key={`${theme.id}-${idx}`}
                            className="w-9 h-9 rounded-xl border-2 border-black/15"
                            style={{ background: color }}
                          />
                        ))}
                      </div>
                      <h3 className="text-lg font-extrabold font-display flex items-center gap-1.5">
                        {active && <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} />}
                        <span>{theme.name}</span>
                      </h3>
                      <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        {theme.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectTheme(theme.id)}
                      className="tactile-btn w-full px-4 py-2.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 border-b-4 min-h-[44px] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap"
                      style={
                        active
                          ? {
                              background: 'var(--mint-soft)',
                              color: 'var(--mint)',
                              borderColor: 'var(--mint)',
                            }
                          : unlocked
                            ? {
                                background: 'var(--sky)',
                                color: '#103B54',
                                borderColor: 'var(--sky-dark)',
                              }
                            : canAfford
                              ? {
                                  background: 'var(--accent)',
                                  color: '#FFFFFF',
                                  borderColor: 'var(--accent-dark)',
                                }
                              : {
                                  background: '#E5DDD0',
                                  color: '#6E5E4F',
                                  borderColor: '#C5B8A5',
                                }
                      }
                    >
                      {active ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>פעיל כעת</span>
                        </>
                      ) : unlocked ? (
                        <span>החליפו לעיצוב זה</span>
                      ) : (
                        <>
                          <CoinIcon className="w-4 h-4" />
                          <span className="tabular-nums">{theme.cost}</span>
                          <span>פתיחת עיצוב</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

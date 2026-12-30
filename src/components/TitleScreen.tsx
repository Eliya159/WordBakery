import { Award, Clock, GraduationCap, ShoppingBag, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { ACHIEVEMENTS, DIFFICULTY_META } from '../game/rules';
import type { Difficulty, GameMode, PersistentProgress } from '../game/types';
import { CoinIcon, WordBakeryLogo } from './BakeryIcons';
import { CustomerArt } from './CustomerArt';

interface TitleScreenProps {
  progress: PersistentProgress;
  difficulty: Difficulty;
  mode: GameMode;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectMode: (m: GameMode) => void;
  onStart: () => void;
  onOpenShop: () => void;
  onOpenAlbum: () => void;
  onOpenParents: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  progress,
  difficulty,
  mode,
  onSelectDifficulty,
  onSelectMode,
  onStart,
  onOpenShop,
  onOpenAlbum,
  onOpenParents,
  onToggleMute,
}: TitleScreenProps) {
  const bestScore = progress.highScores[difficulty];

  return (
    <div className="bakery-wall-pattern min-h-dvh w-full flex flex-col justify-between relative overflow-hidden">
      {/* Striped Bakery Awning */}
      <div className="relative w-full shrink-0 z-10">
        <div className="awning-stripes h-11 sm:h-14 w-full" />
        <div
          className="h-5 w-full"
          style={{
            backgroundImage:
              'radial-gradient(circle at 22px 0px, var(--awning-a) 21px, var(--awning-trim) 22px, transparent 23px), radial-gradient(circle at 66px 0px, var(--awning-b) 21px, var(--awning-trim) 22px, transparent 23px)',
            backgroundSize: '88px 24px',
            backgroundRepeat: 'repeat-x',
          }}
        />
      </div>

      {/* Top Corner Utility Cluster */}
      <div className="absolute top-16 sm:top-20 left-4 right-4 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div
          className="pointer-events-auto flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border-2 font-extrabold tabular-nums text-base shadow-sm"
          style={{
            background: 'var(--hud-bg)',
            borderColor: 'var(--hud-border)',
            color: 'var(--ink)',
          }}
          aria-label={`מטבעות: ${progress.coins}`}
        >
          <CoinIcon className="w-5 h-5" />
          <span>{progress.coins}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenShop}
            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-b-4 font-bold text-sm cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--hud-bg)',
              borderColor: 'var(--hud-border)',
              color: 'var(--ink)',
            }}
          >
            <ShoppingBag className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span className="hidden sm:inline">חנות המאפייה</span>
          </button>

          <button
            type="button"
            onClick={onOpenAlbum}
            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border-2 border-b-4 font-bold text-sm cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--hud-bg)',
              borderColor: 'var(--hud-border)',
              color: 'var(--ink)',
            }}
            aria-label="אלבום עוגיות הזהב"
          >
            <Award className="w-4 h-4" style={{ color: 'var(--butter-dark)' }} />
            <span className="hidden sm:inline">אלבום</span>
            <span className="text-xs font-extrabold tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenParents}
            aria-label="לוח הורים ומורים"
            className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border-2 border-b-4 font-bold text-sm cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--hud-bg)',
              borderColor: 'var(--hud-border)',
              color: 'var(--ink)',
            }}
          >
            <GraduationCap className="w-4 h-4 shrink-0" style={{ color: 'var(--sky-dark)' }} />
            <span className="hidden md:inline">להורים ומורים</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={progress.muted ? 'הפעלת צלילים' : 'השתקת צלילים'}
            className="tactile-btn w-10 h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center cursor-pointer"
            style={{
              background: 'var(--hud-bg)',
              borderColor: 'var(--hud-border)',
              color: 'var(--ink)',
            }}
          >
            {progress.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Main Focal Centerpiece */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pt-9 sm:pt-12 pb-3 sm:pb-6 max-w-4xl mx-auto w-full gap-3 sm:gap-4">
        <div className="flex flex-col items-center text-center">
          <div className="anim-float">
            <WordBakeryLogo className="w-[260px] sm:w-[410px] h-auto drop-shadow-md" />
          </div>
          <p
            className="text-sm sm:text-lg font-bold mt-1"
            style={{
              color: progress.activeTheme === 'space' ? '#F3EEFF' : 'var(--ink-muted)',
            }}
          >
            אופים מילים מתוקות, משרתים לקוחות חמודים וזוכים במדבקות זהב!
          </p>
        </div>

        {/* Difficulty Selector */}
        <section aria-label="בחירת רמת קושי" className="w-full max-w-4xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            {(['letters', 'easy', 'medium', 'hard'] as Difficulty[]).map((level) => {
              const meta = DIFFICULTY_META[level];
              const active = difficulty === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onSelectDifficulty(level)}
                  aria-pressed={active}
                  className="tactile-btn text-right p-2.5 sm:p-3.5 rounded-2xl border-3 border-b-[5px] flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1.5 cursor-pointer"
                  style={{
                    background: active ? 'var(--butter)' : 'var(--surface)',
                    borderColor: active ? 'var(--butter-dark)' : 'var(--surface-border)',
                    color: '#4E342E',
                    boxShadow: active ? '0 8px 16px rgba(0,0,0,0.12)' : '0 3px 8px rgba(0,0,0,0.06)',
                  }}
                >
                  {level === 'letters' ? (
                    <span
                      aria-hidden="true"
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 font-display font-black text-lg sm:text-xl flex items-center justify-center shrink-0"
                      style={{
                        background: 'var(--sky)',
                        borderColor: 'var(--sky-dark)',
                        color: '#103B54',
                      }}
                    >
                      אב
                    </span>
                  ) : (
                    <span className="text-3xl shrink-0">{meta.emoji}</span>
                  )}
                  <div className="min-w-0">
                    <div className="font-extrabold font-display text-base leading-tight">
                      {meta.label} <span className="font-bold text-sm opacity-80">({meta.grades})</span>
                    </div>
                    <div className="text-xs font-semibold opacity-80 mt-0.5 leading-snug">
                      {meta.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Mode Selector */}
        <section aria-label="בחירת מצב משחק" className="w-full max-w-2xl">
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl border-2"
            style={{ background: 'var(--surface)', borderColor: 'var(--surface-border)' }}
          >
            <button
              type="button"
              onClick={() => onSelectMode('relaxed')}
              aria-pressed={mode === 'relaxed'}
              className="py-2.5 px-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                mode === 'relaxed'
                  ? { background: 'var(--sky)', color: '#103B54' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>מאפייה רגועה</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('speed')}
              aria-pressed={mode === 'speed'}
              className="py-2.5 px-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                mode === 'speed'
                  ? { background: 'var(--accent)', color: '#FFFFFF' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>משמרת מהירה (2 דק׳)</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('duo')}
              aria-pressed={mode === 'duo'}
              className="py-2.5 px-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                mode === 'duo'
                  ? { background: '#0288D1', color: '#FFFFFF' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>2 שחקנים (דו-קרב)</span>
            </button>
          </div>
        </section>

        {/* Primary CTA */}
        <div className="flex flex-col items-center gap-2 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="tactile-btn px-10 py-4 rounded-3xl border-b-[6px] font-display font-black text-2xl sm:text-3xl shadow-lg cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--accent)',
              borderColor: 'var(--accent-dark)',
              color: '#FFFFFF',
            }}
          >
            התחילו לאפות!
          </button>

          {bestScore > 0 && (
            <p
              className="text-xs font-bold tabular-nums"
              style={{ color: progress.activeTheme === 'space' ? '#D7CEFF' : 'var(--ink-muted)' }}
            >
              שיא אישי ברמה זו: {bestScore} נקודות
            </p>
          )}
        </div>
      </main>

      {/* Cozy Wooden Bakery Counter Showcase */}
      <div className="relative w-full shrink-0 mt-auto">
        {/* Peeking customers on desktop/tablet */}
        <div className="max-w-4xl mx-auto flex items-end justify-between px-6 sm:px-14 -mb-3 relative z-10 pointer-events-none">
          <div className="hidden sm:flex flex-col items-center">
            <CustomerArt id="bear_chef" mood="waiting" className="w-24 h-24 anim-sway" />
          </div>
          <div className="flex items-end gap-3 mx-auto sm:mx-0">
            <span className="text-3xl sm:text-4xl anim-float" style={{ animationDelay: '0.2s' }} aria-hidden="true">🧁</span>
            <span className="text-3xl sm:text-4xl anim-float" style={{ animationDelay: '0.7s' }} aria-hidden="true">🥐</span>
            <span className="text-3xl sm:text-4xl anim-float" style={{ animationDelay: '1.1s' }} aria-hidden="true">🍪</span>
          </div>
          <div className="hidden sm:flex flex-col items-center">
            <CustomerArt id="owl" mood="waiting" className="w-24 h-24 anim-float" />
          </div>
        </div>

        {/* Counter surface */}
        <div
          className="h-5 w-full border-t-4 border-b-2 relative z-20"
          style={{ background: 'var(--counter-top)', borderColor: 'var(--counter-dark)' }}
        />
        <div
          className="py-2.5 px-4 text-center text-xs sm:text-sm font-semibold relative z-20"
          style={{ background: 'var(--counter-front)', color: '#FFF8EC' }}
        >
          לחיצה או הקלדה לבחירת אותיות · רווח או Enter להתחלה · Esc להשהיה
        </div>
      </div>
    </div>
  );
}

/**
 * Soft, joyful Web Audio API synthesizer for "מאפיית המילים".
 * Zero external audio files — works 100% offline & on GitHub Pages.
 */

class BakeryAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.018, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft doughy pop when selecting a cookie letter tile. */
  playDoughClick(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playTone(340 * jitter, 0.085, 'sine', 0.14, 0, 520 * jitter);
    this.playTone(180 * jitter, 0.06, 'triangle', 0.07, 0, 120);
  }

  /** Gentle downward pop when returning a cookie from the tray. */
  playReturnTile(): void {
    this.playTone(410, 0.08, 'sine', 0.1, 0, 260);
  }

  /** Classic bright bakery oven ding when a word finishes baking. */
  playOvenDing(): void {
    this.playTone(1046.5, 0.42, 'sine', 0.14, 0);
    this.playTone(2093, 0.28, 'sine', 0.06, 0);
    this.playTone(1567.98, 0.35, 'triangle', 0.05, 0.02);
  }

  /** Sparkling cash register chime when coins fly into the register. */
  playCashRegister(): void {
    this.playTone(987.77, 0.16, 'triangle', 0.1, 0.08);
    this.playTone(1318.51, 0.32, 'sine', 0.13, 0.16);
    this.playTone(1975.53, 0.25, 'sine', 0.06, 0.18);
  }

  /** Ascending chord scaled to combo level. */
  playComboChime(combo: number): void {
    const base = combo >= 6 ? 587.33 : combo >= 3 ? 523.25 : 440;
    this.playTone(base, 0.18, 'triangle', 0.1, 0);
    this.playTone(base * 1.25, 0.2, 'triangle', 0.1, 0.07);
    this.playTone(base * 1.5, 0.3, 'sine', 0.11, 0.14);
  }

  /** Happy arpeggio when Bakery Frenzy triggers! */
  playFrenzyStart(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.1, idx * 0.06);
    });
  }

  /** Soft, non-punishing wooden boop on a gentle mistake. */
  playGentleError(): void {
    this.playTone(280, 0.13, 'triangle', 0.1, 0, 220);
    this.playTone(220, 0.18, 'sine', 0.09, 0.11, 185);
  }

  /** Twinkling hint chime. */
  playHint(): void {
    this.playTone(784, 0.16, 'sine', 0.09, 0);
    this.playTone(1174.66, 0.24, 'sine', 0.09, 0.08);
  }

  /** Cheerful purchase jingle for the Bakery Shop. */
  playPurchase(): void {
    this.playTone(659.25, 0.14, 'triangle', 0.1, 0);
    this.playTone(880, 0.18, 'triangle', 0.11, 0.07);
    this.playTone(1174.66, 0.32, 'sine', 0.12, 0.15);
  }

  /** Warm ending jingle when the 2-minute Speed Shift finishes. */
  playShiftEnd(): void {
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    notes.forEach((n, idx) => {
      const delay = idx * 0.1;
      const dur = idx === notes.length - 1 ? 0.55 : 0.16;
      this.playTone(n, dur, 'triangle', 0.12, delay);
    });
  }
}

export const bakeryAudio = new BakeryAudioEngine();

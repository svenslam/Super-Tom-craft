import { GAME_STATE } from './types';

export class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;
  private bgmInterval: number | null = null;
  private bgmStep = 0;
  private _unlockedBuffer = false;
  private getStateFn: () => GAME_STATE = () => GAME_STATE.START;

  setGameStateGetter(fn: () => GAME_STATE) {
    this.getStateFn = fn;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this._unlockedBuffer) {
      try {
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start(0);
        this._unlockedBuffer = true;
      } catch {
        // Ignore Safari audio probe errors
      }
    }
  }

  startBgm() {
    if (this.bgmInterval !== null) return;
    const notes = [
      261.63, 0, 329.63, 392.0, 523.25, 0, 392.0, 329.63,
      293.66, 0, 349.23, 440.0, 392.0, 0, 329.63, 0,
    ];
    this.bgmInterval = window.setInterval(() => {
      if (this.muted || this.getStateFn() !== GAME_STATE.PLAYING) return;
      const freq = notes[this.bgmStep % notes.length];
      this.bgmStep++;
      if (freq > 0) {
        this.playTone(freq, 'triangle', 0.14, 0, null, 0.045);
      }
    }, 240);
  }

  stopBgm() {
    if (this.bgmInterval !== null) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  toggleMute(): boolean {
    this.unlock();
    this.muted = !this.muted;
    if (!this.muted) {
      this.playTone(660, 'sine', 0.1, 0, 880, 0.14);
    }
    return this.muted;
  }

  playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    startTimeOffset = 0,
    slideToFreq: number | null = null,
    volume = 0.16,
  ) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + startTimeOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  jump() {
    this.playTone(240, 'square', 0.2, 0, 620, 0.14);
  }

  slimeBounce() {
    this.playTone(150, 'sine', 0.28, 0, 760, 0.2);
    this.playTone(240, 'triangle', 0.22, 0.04, 880, 0.15);
  }

  diamond() {
    this.playTone(987.77, 'sine', 0.08, 0, null, 0.17);
    this.playTone(1318.51, 'sine', 0.22, 0.07, null, 0.17);
  }

  slimeballCollect() {
    this.playTone(440, 'sine', 0.09, 0, 660, 0.18);
    this.playTone(660, 'triangle', 0.16, 0.07, 990, 0.16);
  }

  letterCollect(count: number) {
    const base = 523.25 + count * 90;
    this.playTone(base, 'square', 0.1, 0, null, 0.16);
    this.playTone(base * 1.25, 'square', 0.1, 0.08, null, 0.16);
    this.playTone(base * 1.5, 'triangle', 0.28, 0.16, null, 0.2);
  }

  allLettersUnlocked() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.25, i * 0.07, null, 0.18);
    });
  }

  enter3DMode() {
    const arpeggio = [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    arpeggio.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.22, i * 0.06, f * 1.06, 0.18);
      this.playTone(f * 0.5, 'sine', 0.24, i * 0.06, null, 0.12);
    });
  }

  exit3DMode() {
    const arpeggio = [783.99, 523.25, 392.0, 261.63];
    arpeggio.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.14, i * 0.05, null, 0.14);
    });
  }

  blockadeWarning() {
    this.playTone(150, 'sawtooth', 0.14, 0, 120, 0.18);
    this.playTone(130, 'sawtooth', 0.18, 0.14, 95, 0.18);
  }

  bumpBlock() {
    this.playTone(150, 'triangle', 0.1, 0, 80, 0.18);
  }

  breakBlock() {
    this.playTone(180, 'sawtooth', 0.08, 0, 60, 0.16);
    this.playTone(110, 'square', 0.1, 0.05, 45, 0.15);
  }

  pickaxeSwing() {
    this.playTone(420, 'triangle', 0.07, 0, 190, 0.14);
  }

  pickaxeMine() {
    this.playTone(580, 'square', 0.06, 0, 220, 0.18);
    this.playTone(190, 'sawtooth', 0.12, 0.04, 75, 0.19);
  }

  portalEnter() {
    const notes = [330, 440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => {
      this.playTone(f, 'sine', 0.25, i * 0.08, f * 1.15, 0.16);
    });
  }

  tntExplosion() {
    this.playTone(120, 'sawtooth', 0.28, 0, 35, 0.24);
    this.playTone(85, 'square', 0.32, 0.04, 28, 0.22);
  }

  megaExplosion() {
    for (let i = 0; i < 4; i++) {
      this.playTone(130 - i * 18, 'sawtooth', 0.45, i * 0.08, 24, 0.26);
      this.playTone(90 - i * 12, 'square', 0.48, i * 0.08 + 0.03, 20, 0.24);
    }
  }

  redstoneSwitch() {
    this.playTone(440, 'square', 0.07, 0, 660, 0.17);
    this.playTone(880, 'triangle', 0.16, 0.06, 1180, 0.18);
  }

  pipeWarp() {
    const notes = [523.25, 440, 349.23, 261.63, 196.0];
    notes.forEach((f, i) => {
      this.playTone(f, 'square', 0.1, i * 0.07, f * 0.85, 0.16);
    });
  }

  fireballWhoosh() {
    this.playTone(320, 'sawtooth', 0.16, 0, 110, 0.1);
  }

  powerupSpawn() {
    const notes = [330, 392, 659, 523, 587, 784];
    notes.forEach((n, i) => {
      this.playTone(n, 'square', 0.09, i * 0.06, null, 0.12);
    });
  }

  powerupCollect() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.11, i * 0.07, null, 0.18);
    });
  }

  stompEnemy() {
    this.playTone(320, 'square', 0.07, 0, 110, 0.17);
    this.playTone(480, 'square', 0.1, 0.06, 620, 0.14);
  }

  hurt() {
    this.playTone(300, 'sawtooth', 0.14, 0, 140, 0.18);
    this.playTone(210, 'sawtooth', 0.2, 0.12, 95, 0.18);
  }

  checkpoint() {
    this.playTone(587.33, 'triangle', 0.1, 0, null, 0.16);
    this.playTone(880.0, 'triangle', 0.2, 0.1, null, 0.16);
  }

  gameOver() {
    const notes = [392.0, 369.99, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, 'sawtooth', i === 4 ? 0.45 : 0.18, i * 0.18, null, 0.15);
    });
  }

  victoryFanfare() {
    const melody = [
      { f: 392.0, d: 0.16, t: 0.0 },
      { f: 523.25, d: 0.24, t: 0.18 },
      { f: 523.25, d: 0.16, t: 0.44 },
      { f: 659.25, d: 0.24, t: 0.62 },
      { f: 523.25, d: 0.18, t: 0.88 },
      { f: 587.33, d: 0.26, t: 1.08 },
      { f: 493.88, d: 0.22, t: 1.36 },
      { f: 523.25, d: 0.45, t: 1.6 },
      { f: 659.25, d: 0.15, t: 2.12 },
      { f: 783.99, d: 0.15, t: 2.28 },
      { f: 1046.5, d: 0.55, t: 2.45 },
    ];
    melody.forEach((note) => {
      this.playTone(note.f, 'square', note.d, note.t, null, 0.15);
      this.playTone(note.f * 0.5, 'triangle', note.d, note.t, null, 0.13);
    });
  }

  ghastDramaticEntrance() {
    // Low ominous Nether rumble + eerie Ghast wail
    this.playTone(110, 'sawtooth', 0.65, 0, 58, 0.22);
    this.playTone(620, 'triangle', 0.45, 0.12, 310, 0.16);
    this.playTone(440, 'sine', 0.55, 0.32, 220, 0.14);
  }

  ghastAbduct() {
    // Suspenseful descending/warping Nether abduction motif
    const notes = [392.0, 369.99, 349.23, 311.13, 277.18, 220.0];
    notes.forEach((f, i) => {
      this.playTone(f, 'sawtooth', 0.28, i * 0.22, f * 0.94, 0.14);
      this.playTone(f * 0.5, 'triangle', 0.3, i * 0.22, null, 0.15);
    });
  }

  bossBattleStart() {
    // Heroic + dramatic boss clash fanfare
    const chord = [196.0, 293.66, 392.0, 493.88, 587.33];
    chord.forEach((f, i) => {
      this.playTone(f, 'square', 0.22, i * 0.08, null, 0.15);
      this.playTone(f * 0.5, 'sawtooth', 0.3, i * 0.08, null, 0.12);
    });
  }

  playerFireball() {
    this.playTone(520, 'triangle', 0.11, 0, 880, 0.16);
    this.playTone(260, 'sawtooth', 0.12, 0.02, 120, 0.12);
  }

  bossHit() {
    this.playTone(240, 'sawtooth', 0.14, 0, 90, 0.22);
    this.playTone(620, 'square', 0.12, 0.03, 310, 0.16);
  }

  cageShatter() {
    const shimmer = [659.25, 783.99, 1046.5, 1318.51, 1567.98];
    shimmer.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.22, i * 0.06, f * 1.08, 0.16);
    });
  }

  pedalTick(speedNorm: number) {
    const freq = 220 + Math.min(1, speedNorm) * 260;
    this.playTone(freq, 'triangle', 0.045, 0, freq * 1.15, 0.06);
  }

  bikeBell() {
    this.playTone(1396.91, 'sine', 0.12, 0, null, 0.14);
    this.playTone(1760.0, 'sine', 0.18, 0.11, null, 0.14);
  }

  arriveBejo() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.2, i * 0.09, null, 0.16);
    });
  }

  forkliftHopperSuccess() {
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.24, i * 0.075, null, 0.17);
      this.playTone(f * 0.5, 'sine', 0.24, i * 0.075, null, 0.1);
    });
  }

  heroicRomanticFinale() {
    // Deel 1 (0.0s - 3.3s): Heroïsche koperblazer-fanfare met warme bas
    const fanfare: Array<{ f: number; bass: number; d: number; t: number }> = [
      { f: 392.0, bass: 130.81, d: 0.22, t: 0.0 },   // G4 / C3
      { f: 523.25, bass: 130.81, d: 0.32, t: 0.24 }, // C5
      { f: 587.33, bass: 146.83, d: 0.2, t: 0.6 },   // D5
      { f: 659.25, bass: 164.81, d: 0.45, t: 0.82 }, // E5
      { f: 523.25, bass: 174.61, d: 0.22, t: 1.32 }, // C5 / F3
      { f: 659.25, bass: 174.61, d: 0.22, t: 1.56 }, // E5
      { f: 783.99, bass: 196.0, d: 0.52, t: 1.82 },  // G5 / G3
      { f: 880.0, bass: 174.61, d: 0.26, t: 2.38 },  // A5
      { f: 987.77, bass: 196.0, d: 0.28, t: 2.66 },  // B5
      { f: 1046.5, bass: 130.81, d: 0.72, t: 2.96 }, // C6!
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, 'triangle', n.d, n.t, null, 0.16);
      this.playTone(n.f * 0.5, 'sawtooth', n.d * 0.9, n.t, null, 0.065);
      this.playTone(n.bass, 'sine', n.d * 1.1, n.t, null, 0.14);
    });

    // Deel 2 (3.75s - 9.2s): Romantisch thema met zachte harp-arpeggio's en strijkers
    const romanticMelody: Array<{ f: number; d: number; t: number }> = [
      { f: 659.25, d: 0.42, t: 3.8 },  // E5
      { f: 783.99, d: 0.38, t: 4.24 }, // G5
      { f: 698.46, d: 0.36, t: 4.64 }, // F5
      { f: 659.25, d: 0.4, t: 5.02 },  // E5
      { f: 587.33, d: 0.62, t: 5.44 }, // D5

      { f: 523.25, d: 0.38, t: 6.12 }, // C5
      { f: 659.25, d: 0.38, t: 6.52 }, // E5
      { f: 783.99, d: 0.42, t: 6.92 }, // G5
      { f: 880.0, d: 0.45, t: 7.36 },  // A5
      { f: 783.99, d: 0.42, t: 7.84 }, // G5
      { f: 1046.5, d: 1.15, t: 8.3 },  // C6 (warm slotakkoord)
    ];
    romanticMelody.forEach((n) => {
      this.playTone(n.f, 'sine', n.d, n.t, null, 0.16);
      this.playTone(n.f * 0.5, 'triangle', n.d * 1.05, n.t, null, 0.1);
    });

    // Zachte harp-arpeggio's onder het romantische gedeelte
    const chords: Array<{ t: number; notes: number[] }> = [
      { t: 3.8, notes: [261.63, 329.63, 392.0, 523.25] },   // C maj
      { t: 4.64, notes: [220.0, 261.63, 329.63, 440.0] },   // A min
      { t: 5.44, notes: [196.0, 246.94, 293.66, 392.0] },   // G maj
      { t: 6.12, notes: [174.61, 220.0, 261.63, 349.23] },  // F maj
      { t: 6.92, notes: [261.63, 329.63, 392.0, 523.25] },  // C maj
      { t: 7.84, notes: [196.0, 246.94, 293.66, 392.0] },   // G maj
      { t: 8.3, notes: [261.63, 329.63, 392.0, 523.25, 659.25] }, // C maj7 slot
    ];
    chords.forEach((ch) => {
      ch.notes.forEach((f, idx) => {
        this.playTone(f, 'sine', 0.65, ch.t + idx * 0.1, null, 0.085);
      });
    });
  }

  creeperExplosion() {
    this.playTone(880, 'sawtooth', 0.06, 0, 1320, 0.09);
    this.playTone(135, 'sawtooth', 0.34, 0.04, 28, 0.28);
    this.playTone(90, 'square', 0.36, 0.06, 22, 0.24);
  }

  chickenEgg() {
    this.playTone(520, 'sine', 0.06, 0, 740, 0.11);
    this.playTone(390, 'triangle', 0.07, 0.05, 310, 0.08);
  }

  chickPeep() {
    this.playTone(1240, 'sine', 0.06, 0, 1560, 0.09);
    this.playTone(1380, 'sine', 0.07, 0.08, 1680, 0.09);
  }

  slowMoEnter() {
    this.playTone(340, 'sine', 0.26, 0, 95, 0.14);
    this.playTone(170, 'triangle', 0.28, 0.02, 65, 0.12);
  }

  electricZap() {
    this.playTone(980, 'sawtooth', 0.055, 0, 420, 0.14);
    this.playTone(1520, 'square', 0.06, 0.02, 680, 0.11);
    this.playTone(620, 'triangle', 0.09, 0.05, 1180, 0.12);
  }

  orcRoar() {
    this.playTone(115, 'sawtooth', 0.42, 0, 58, 0.24);
    this.playTone(82, 'square', 0.48, 0.06, 46, 0.2);
    this.playTone(165, 'sawtooth', 0.28, 0.12, 72, 0.15);
  }

  barrelSmash() {
    this.playTone(480, 'square', 0.08, 0, 140, 0.22);
    this.playTone(210, 'sawtooth', 0.14, 0.04, 75, 0.2);
    this.playTone(680, 'triangle', 0.12, 0.08, 960, 0.14);
  }

  rivetPop() {
    this.playTone(580, 'square', 0.08, 0, 880, 0.18);
    this.playTone(220, 'triangle', 0.18, 0.06, 95, 0.18);
    this.playTone(1046.5, 'sine', 0.2, 0.1, null, 0.16);
  }

  kongRoar() {
    this.playTone(135, 'sawtooth', 0.35, 0, 70, 0.24);
    this.playTone(95, 'square', 0.42, 0.05, 52, 0.22);
    this.playTone(175, 'sawtooth', 0.25, 0.14, 85, 0.16);
  }

  springBoing() {
    this.playTone(220, 'sine', 0.14, 0, 740, 0.2);
    this.playTone(340, 'triangle', 0.22, 0.05, 980, 0.16);
  }

  surpriseBonus() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.16, i * 0.06, null, 0.16);
    });
  }
}

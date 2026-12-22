/**
 * Zero-dependency dreamy ambient music box & warm pad synthesizer (Web Audio API).
 * Starts only after an explicit user interaction so autoplay policies are respected.
 */
class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private padOscs: OscillatorNode[] = [];
  private playing = false;
  private step = 0;

  // Gentle Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4 progression frequencies (Hz)
  private readonly melodyNotes = [
    523.25, // C5
    659.25, // E5
    587.33, // D5
    698.46, // F5
    659.25, // E5
    523.25, // C5
    440.0,  // A4
    523.25, // C5
    466.16, // Bb4
    587.33, // D5
    659.25, // E5
    783.99, // G5
    698.46, // F5
    587.33, // D5
    523.25, // C5
    392.0,  // G4
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private playBellNote(freq: number, time: number, volume = 0.09) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, time);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, time);

    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.exponentialRampToValueAtTime(volume, time + 0.035);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + 2.3);

    osc.connect(noteGain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(noteGain);
    noteGain.connect(master);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + 2.4);
    overtone.stop(time + 2.4);
  }

  private startPad() {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.padOscs.length > 0) return;

    const padFreqs = [174.61, 220.0, 261.63]; // F3, A3, C4
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.04;

    filter.connect(padGain);
    padGain.connect(master);

    this.padOscs = padFreqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 4;
      osc.connect(filter);
      osc.start();
      return osc;
    });
  }

  public start(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (this.playing) return true;
    this.playing = true;
    this.startPad();

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(0.0001, this.masterGain.gain.value),
      now
    );
    this.masterGain.gain.exponentialRampToValueAtTime(0.45, now + 1.1);

    const scheduleStep = () => {
      if (!this.ctx || !this.playing) return;
      const t = this.ctx.currentTime + 0.04;
      const freq = this.melodyNotes[this.step % this.melodyNotes.length];
      this.playBellNote(freq, t, 0.085);
      if (this.step % 4 === 0) {
        this.playBellNote(freq * 0.5, t, 0.06);
      }
      this.step += 1;
    };

    scheduleStep();
    this.intervalId = window.setInterval(scheduleStep, 920);
    return true;
  }

  public stop() {
    this.playing = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start();
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public dispose() {
    this.stop();
    this.padOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignore already stopped oscillator
      }
    });
    this.padOscs = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const romanticAudio = new RomanticAudioEngine();

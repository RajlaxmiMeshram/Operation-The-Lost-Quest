// Procedural Retro Chiptune Audio Engine using Web Audio API

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private currentBgm: string | null = null;
  private bgmInterval: NodeJS.Timeout | null = null;
  private bgmSources: OscillatorNode[] = [];

  constructor() {
    // Audio context will be initialized on first user interaction
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.connect(this.ctx.destination);
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);

      // Initial volume settings
      this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      this.musicGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    } catch (e) {
      console.warn('Web Audio API not supported in this browser:', e);
    }
  }

  public updateVolume(mute: boolean, musicVol: number, sfxVol: number) {
    this.init();
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;

    const targetMaster = mute ? 0 : 0.3;
    const targetMusic = musicVol / 100;
    const targetSfx = sfxVol / 100;

    this.masterGain.gain.setTargetAtTime(targetMaster, this.ctx.currentTime, 0.1);
    this.musicGain.gain.setTargetAtTime(targetMusic, this.ctx.currentTime, 0.1);
    this.sfxGain.gain.setTargetAtTime(targetSfx, this.ctx.currentTime, 0.1);
  }

  // --- SOUND EFFECTS (SFX) ---

  public playBlip() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  public playSelect() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  public playPickup() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    const now = this.ctx.currentTime;
    
    // Play double note
    this.playTone(523.25, 'triangle', now, 0.08); // C5
    this.playTone(659.25, 'triangle', now + 0.08, 0.15); // E5
  }

  public playDamage() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  }

  public playHit() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    // Noise burst
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  public playGameOver() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    this.stopBgm();
    const now = this.ctx.currentTime;
    
    // Sad minor chord descending
    this.playTone(392.00, 'sawtooth', now, 0.2); // G4
    this.playTone(311.13, 'sawtooth', now + 0.2, 0.2); // Eb4
    this.playTone(261.63, 'sawtooth', now + 0.4, 0.5); // C4
  }

  public playVictory() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.resumeContext();

    this.stopBgm();
    const now = this.ctx.currentTime;

    // Upbeat fanfare
    this.playTone(523.25, 'triangle', now, 0.1); // C5
    this.playTone(523.25, 'triangle', now + 0.1, 0.1); // C5
    this.playTone(523.25, 'triangle', now + 0.2, 0.1); // C5
    this.playTone(523.25, 'triangle', now + 0.3, 0.25); // C5
    this.playTone(415.30, 'triangle', now + 0.55, 0.15); // Ab4
    this.playTone(466.16, 'triangle', now + 0.7, 0.15); // Bb4
    this.playTone(523.25, 'triangle', now + 0.85, 0.55); // C5
  }

  private playTone(freq: number, type: OscillatorType, start: number, duration: number) {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.15, start);
    gain.gain.exponentialRampToValueAtTime(0.01, start + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(start);
    osc.stop(start + duration);
  }

  // --- BACKGROUND MUSIC (BGM) ---

  public playBgm(theme: 'title' | 'level' | 'boss' | 'climax') {
    this.init();
    if (!this.ctx || !this.musicGain) return;
    this.resumeContext();

    if (this.currentBgm === theme) return;
    this.stopBgm();
    this.currentBgm = theme;

    let index = 0;

    // Frequencies representing music notes
    const melodies = {
      title: [261.63, 293.66, 329.63, 349.23, 392.00, 329.63, 349.23, 392.00, 440.00, 523.25, 493.88, 440.00, 392.00, 349.23, 329.63, 293.66], // C Major / Hopeful
      level: [329.63, 392.00, 440.00, 523.25, 493.88, 392.00, 329.63, 349.23, 261.63, 293.66, 329.63, 349.23, 392.00, 329.63, 293.66, 261.63], // Peaceful Forest path
      boss: [146.83, 146.83, 293.66, 146.83, 164.81, 164.81, 329.63, 164.81, 174.61, 174.61, 349.23, 174.61, 220.00, 220.00, 440.00, 392.00], // Intense minor theme
      climax: [440.00, 523.25, 659.25, 587.33, 392.00, 493.88, 587.33, 523.25, 349.23, 440.00, 523.25, 493.88, 329.63, 392.00, 493.88, 440.00] // Dynamic chord outline
    };

    const tempo = theme === 'boss' ? 150 : 240; // milliseconds per note
    const notes = melodies[theme];
    const waveType = theme === 'boss' ? 'sawtooth' : 'triangle';

    const scheduleNextNote = () => {
      if (this.currentBgm !== theme) return;
      
      const now = this.ctx!.currentTime;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = waveType;
      osc.frequency.setValueAtTime(notes[index], now);

      // Bass notes accompaniment
      let bassOsc: OscillatorNode | null = null;
      if (index % 2 === 0) {
        bassOsc = this.ctx!.createOscillator();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(notes[index] / 2, now);
        bassOsc.connect(gain);
      }

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + (tempo / 1000) * 0.9);

      osc.connect(gain);
      gain.connect(this.musicGain!);

      osc.start(now);
      osc.stop(now + (tempo / 1000));
      this.bgmSources.push(osc);

      if (bassOsc) {
        bassOsc.start(now);
        bassOsc.stop(now + (tempo / 1000));
        this.bgmSources.push(bassOsc);
      }

      // Cleanup finished sources
      setTimeout(() => {
        osc.disconnect();
        if (bassOsc) bassOsc.disconnect();
        gain.disconnect();
      }, tempo + 100);

      index = (index + 1) % notes.length;
      this.bgmInterval = setTimeout(scheduleNextNote, tempo);
    };

    scheduleNextNote();
  }

  public stopBgm() {
    this.currentBgm = null;
    if (this.bgmInterval) {
      clearTimeout(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.bgmSources.forEach(src => {
      try {
        src.stop();
      } catch (e) {}
    });
    this.bgmSources = [];
  }

  private resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

// Export a singleton instance of the Audio Engine
export const audioEngine = new AudioEngine();

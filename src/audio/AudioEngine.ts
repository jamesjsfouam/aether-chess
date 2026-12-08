import { publicAsset } from '../config/assets';
import { Howl, Howler } from 'howler';
import type { AbilityId, ArenaEnvironmentId, FactionId, PieceType } from '../engine/types';

type SfxKey =
  | 'move'
  | 'capture'
  | 'check'
  | 'victory'
  | 'defeat'
  | 'low_time'
  | 'brilliant'
  | 'laser'
  | 'laser_lock'
  | 'shield'
  | 'alien'
  | 'warp'
  | 'ui_glass';

const SFX_PATHS: Record<SfxKey, string> = {
  move: publicAsset('/assets/sfx/Move.mp3'),
  capture: publicAsset('/assets/sfx/Capture.mp3'),
  check: publicAsset('/assets/sfx/Check.mp3'),
  victory: publicAsset('/assets/sfx/Victory.mp3'),
  defeat: publicAsset('/assets/sfx/Defeat.mp3'),
  low_time: publicAsset('/assets/sfx/LowTime.mp3'),
  brilliant: publicAsset('/assets/sfx/Brilliant.mp3'),
  laser: publicAsset('/assets/sfx/laser.mp3'),
  laser_lock: publicAsset('/assets/sfx/laser_lock.mp3'),
  shield: publicAsset('/assets/sfx/shield.mp3'),
  alien: publicAsset('/assets/sfx/alien.mp3'),
  warp: publicAsset('/assets/sfx/warp.mp3'),
  ui_glass: publicAsset('/assets/sfx/ui_glass.mp3'),
};

export class AudioEngine {
  private sfx: Partial<Record<SfxKey, Howl>> = {};
  private bgm: Howl | null = null;
  private fadingTracks = new Map<Howl, number>();
  private bgmTrack: 'tactical' | 'arcade' | 'intense' | 'mystic' = 'tactical';
  private pauseTimer: number | null = null;
  private duckTimer: number | null = null;
  private phonkTimer: number | null = null;
  private phonkStep = 0;
  private listenersAttached = false;

  private hudVolume = 0.55;
  public sfxVolume = 0.8;
  public musicVolume = 0.25;
  public sfxMuted = false;
  public musicMuted = false;
  public musicPlaying = false;

  constructor() {
    this.attachResumeListeners();
  }

  private attachResumeListeners(): void {
    if (typeof window === 'undefined' || this.listenersAttached) return;
    this.listenersAttached = true;

    const resumeCtx = () => {
      try {
        const ctx = Howler.ctx as AudioContext | undefined;
        if (ctx && ctx.state === 'suspended') {
          void ctx.resume();
        }
        if (this.musicPlaying && !this.musicMuted && this.bgm && !this.bgm.playing()) {
          this.bgm.volume(this.musicVolume);
          this.bgm.play();
        }
      } catch {
        // Ignore browser autoplay restrictions
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        resumeCtx();
      }
    });
    window.addEventListener('pointerdown', resumeCtx, { passive: true });
    window.addEventListener('keydown', resumeCtx, { passive: true });
  }

  private getSfx(key: SfxKey): Howl | null {
    if (typeof window === 'undefined') return null;
    if (!this.sfx[key]) {
      this.sfx[key] = new Howl({
        src: [SFX_PATHS[key]],
        preload: true,
        volume: this.sfxVolume,
      });
    }
    return this.sfx[key]!;
  }

  private getBgm(): Howl | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgm) {
      const src =
        this.bgmTrack === 'arcade'
          ? publicAsset('/assets/music/bgm_arcade.mp3')
          : this.bgmTrack === 'intense'
          ? publicAsset('/assets/music/bgm_combat_intense.mp3')
          : this.bgmTrack === 'mystic'
          ? publicAsset('/assets/music/bgm_ambient_mystic.mp3')
          : publicAsset('/assets/music/bgm.mp3');
      this.bgm = new Howl({
        src: [src],
        loop: true,
        volume: 0,
        html5: false,
      });
    }
    return this.bgm;
  }

  public setMusicTrack(track: 'tactical' | 'arcade' | 'intense' | 'mystic'): void {
    if (this.bgmTrack === track) return;
    const previous = this.bgm;
    const wasPlaying = this.musicPlaying && !this.musicMuted;
    this.bgm = null;
    this.bgmTrack = track;
    if (previous && wasPlaying) {
      previous.fade(previous.volume(), 0, 1500);
      const timer = window.setTimeout(() => {
        previous.unload();
        this.fadingTracks.delete(previous);
      }, 1550);
      this.fadingTracks.set(previous, timer);
    } else {
      previous?.unload();
    }
    if (wasPlaying) this.startMusic();
  }

  public startLobbyMusic(): void {
    if (this.musicMuted) return;
    this.bgmTrack = 'mystic';
    this.musicPlaying = true;
    this.startMusic();
  }

  private clearFadingTracks() {
    for (const [track, timer] of this.fadingTracks) {
      window.clearTimeout(timer);
      track.unload();
    }
    this.fadingTracks.clear();
  }

  public setHudVolume(volume: number) {
    this.hudVolume = Math.max(0, Math.min(1, volume));
  }

  private playSfx(key: SfxKey, baseVol = 1, customRate?: number): void {
    try {
      const volume = key === 'ui_glass' ? this.hudVolume : this.sfxMuted ? 0 : this.sfxVolume;
      if (volume <= 0.01) return;
      const ctx = Howler.ctx as AudioContext | undefined;
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
      const howl = this.getSfx(key);
      if (!howl) return;

      const rate = customRate ?? 0.96 + Math.random() * 0.08;
      const id = howl.play();
      howl.volume(Math.min(1, baseVol * volume), id);
      howl.rate(rate, id);
    } catch {
      // Ignore audio decode errors
    }
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  public setMusicVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    if (this.musicVolume === clamped) return;
    this.musicVolume = clamped;
    if (this.bgm && this.musicPlaying && !this.musicMuted && this.duckTimer === null) {
      this.bgm.volume(this.musicVolume);
    }
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
  }

  public setMusicMuted(muted: boolean): void {
    if (this.musicMuted === muted) return;
    this.musicMuted = muted;
    if (muted) {
      this.pauseMusic();
    } else {
      this.startMusic();
    }
  }

  public setMusicTension(tense: boolean): void {
    if (!this.bgm || !this.musicPlaying || this.musicMuted) return;
    this.bgm.rate(tense ? 1.03 : 1.0);
  }

  public crossfadeToArena(envId: ArenaEnvironmentId, phase: number, opening: 'tactical' | 'arcade'): void {
    const target = phase >= 2 ? 'intense'
      : phase === 1 || envId === 'quantum' ? 'mystic'
      : envId === 'hive' ? 'arcade' : opening;
    this.setMusicTrack(target);
  }

  public playUiGlass(): void {
    this.playSfx('ui_glass', 0.45, 1.02);
  }

  public playSpatialMove(pieceType: PieceType = 'p', col = 3.5): void {
    this.playSfx('move', 0.9);
    if (this.sfxMuted || this.sfxVolume <= 0.01) return;
    try {
      const ctx = (Howler.ctx as AudioContext | undefined) ?? null;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      const isHeavy = pieceType === 'r' || pieceType === 'k' || pieceType === 'q';
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isHeavy ? 115 : 175, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime((isHeavy ? 0.16 : 0.1) * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      if (panner) {
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, (col - 3.5) / 4.2)), now);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Ignore WebAudio errors
    }
  }

  public startMusic(): void {
    try {
      if (this.musicMuted) return;
      const ctx = Howler.ctx as AudioContext | undefined;
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
      const bgm = this.getBgm();
      if (!bgm) return;

      if (this.pauseTimer !== null) {
        window.clearTimeout(this.pauseTimer);
        this.pauseTimer = null;
      }

      if (!bgm.playing()) {
        bgm.volume(0);
        bgm.play();
      }
      bgm.fade(bgm.volume(), this.musicVolume, 1500);
      this.musicPlaying = true;
    } catch {
      // Ignore audio autoplay errors
    }
  }

  public pauseMusic(): void {
    this.clearFadingTracks();
    try {
      if (!this.bgm) {
        this.musicPlaying = false;
        return;
      }
      if (this.pauseTimer !== null) {
        window.clearTimeout(this.pauseTimer);
        this.pauseTimer = null;
      }
      const currentVol = this.bgm.volume();
      this.bgm.fade(currentVol, 0, 800);
      this.musicPlaying = false;
      this.pauseTimer = window.setTimeout(() => {
        if (!this.musicPlaying) {
          this.bgm?.pause();
        }
        this.pauseTimer = null;
      }, 850);
    } catch {
      this.musicPlaying = false;
    }
  }

  public stopMusic(): void {
    this.clearFadingTracks();
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    this.bgm?.stop();
    this.musicPlaying = false;
  }

  public duckMusic(durationMs = 1000): void {
    if (!this.bgm || !this.musicPlaying || this.musicMuted) return;
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    const targetDuck = Math.max(0.01, this.musicVolume * 0.1);
    this.bgm.fade(this.bgm.volume(), targetDuck, 100);
    this.duckTimer = window.setTimeout(() => {
      if (this.bgm && this.musicPlaying && !this.musicMuted) {
        this.bgm.fade(this.bgm.volume(), this.musicVolume, 400);
      }
      this.duckTimer = null;
    }, durationMs);
  }

  public playCastlingSlide(): void {
    this.playSfx('move', 0.7, 0.72);
  }

  public playHeavyStoneLock(): void {
    this.playSfx('capture', 0.75, 0.57);
  }

  public playCastle2D(): void {
    this.playCastlingSlide();
    window.setTimeout(() => this.playHeavyStoneLock(), 180);
  }

  public playMove(pieceType?: PieceType): void {
    this.playSfx('move', 0.9);
    if (pieceType) {
      this.playPieceLand(pieceType);
    }
  }

  public playSelect(_pieceType: PieceType = 'p'): void {
    this.playUiGlass();
  }

  public playPieceLand(pieceType: PieceType = 'p'): void {
    this.playSfx('move', pieceType === 'r' || pieceType === 'k' ? 0.58 : 0.32, 0.82);
  }

  public playCapture(faction: FactionId): void {
    this.playSfx('capture', 0.95);
    if (faction === 'medieval') {
      this.playSfx('shield', 0.45);
    } else if (faction === 'future') {
      this.playSfx('laser_lock', 0.38);
    } else if (faction === 'alien') {
      this.playSfx('alien', 0.35);
    }
  }

  public playLaserLock(): void {
    this.playSfx('laser_lock', 0.85);
  }

  public playLaserFire(): void {
    this.playSfx('laser', 0.9);
  }

  public playMajorMutation(): void {
    this.playSfx('alien', 0.85, 1.08);
    this.playSfx('brilliant', 0.45, 1.04);
  }

  public playLowTimeTick(): void {
    this.playSfx('low_time', 0.65, 1.0);
  }

  public playAbility(ability: AbilityId | 'shield_bounce' | 'egg_hatch'): void {
    if (ability === 'warp_jump') {
      this.playSfx('warp', 0.85);
    } else if (ability === 'orbital_laser') {
      this.playLaserFire();
    } else if (ability === 'shield_bounce' || ability === 'blessing' || ability === 'call_to_arms') {
      this.playSfx('shield', 0.85);
    } else {
      this.playSfx('alien', 0.8);
    }
  }

  public playPinBlock(): void {
    this.playSfx('shield', 0.42, 1.15);
  }

  public playCheck(): void {
    this.playSfx('check', 0.9, 1.0);
    this.playSfx('capture', 0.55, 0.55);
  }

  public playEscapeBlockTick(stepIndex: number): void {
    const rate = Math.min(1.6, 0.95 + stepIndex * 0.08);
    this.playSfx('low_time', 0.78, rate);
  }

  public playFinisherImpact(pieceType: PieceType, faction: FactionId): void {
    this.duckMusic(1400);
    this.playSfx('laser', pieceType === 'r' ? 0.95 : 0.72, 0.45);
    if (faction === 'medieval') {
      this.playSfx('shield', 0.85, 0.7);
    } else if (faction === 'alien') {
      this.playSfx('alien', 0.85, 0.8);
    } else {
      this.playSfx('warp', 0.75, 0.85);
    }
    this.playSfx('capture', 0.9, 0.58);
  }

  public playCountdownTick(): void {
    this.playSfx('low_time', 0.75, 1.05);
  }

  public playStamp(): void {
    this.playSfx('capture', 0.95, 0.65);
    this.playSfx('shield', 0.7, 0.8);
  }

  public playBrilliant(): void {
    this.playSfx('brilliant', 0.9);
  }

  public playBrilliantImpact(faction: FactionId): void {
    this.duckMusic(1300);
    window.setTimeout(() => {
      this.playSfx('warp', 0.45, 1.35);
    }, 250);
    window.setTimeout(() => {
      this.playSfx('laser', 0.78, 0.42);
      this.playSfx('brilliant', 1.0, 1.0);
      if (faction === 'medieval') this.playSfx('shield', 0.5, 0.72);
      if (faction === 'alien') this.playSfx('alien', 0.5, 0.78);
    }, 330);
  }

  public playCheckmate(
    playerWon: boolean,
    faction: FactionId = 'future',
    overpowered = false
  ): void {
    this.duckMusic(1400);
    const subKey: SfxKey =
      faction === 'medieval' ? 'shield' : faction === 'alien' ? 'alien' : 'laser';
    this.playSfx(subKey, 0.75, 0.55);
    this.playSfx(playerWon ? 'victory' : 'defeat', 0.95, 1.0);
    // Sub-bass checkmate chord
    try {
      const ctx = (Howler.ctx as AudioContext | undefined) ?? null;
      if (ctx && !this.sfxMuted) {
        if (ctx.state === 'suspended') void ctx.resume();
        const now = ctx.currentTime;
        const freqs = playerWon ? [55, 82.41, 110] : [49, 73.42, 92.5];
        for (const f of freqs) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(260, now);
          gain.gain.setValueAtTime(0.11 * this.sfxVolume, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 1.2);
        }
      }
    } catch {
      // Ignore WebAudio errors
    }
    if (overpowered) {
      window.setTimeout(() => {
        this.playSfx('laser', 0.6, 0.45);
      }, 180);
    }
  }

  public playBossAlarm(): void {
    this.duckMusic(2000);
    [0, 240, 480].forEach((delay, idx) => {
      window.setTimeout(() => {
        this.playSfx('low_time', 0.9, idx % 2 === 0 ? 1.15 : 0.92);
        this.playSfx('laser_lock', 0.75, 0.85);
      }, delay);
    });
  }

  public startPhonkEditGroove(): void {
    if (typeof window === 'undefined' || this.musicMuted || this.phonkTimer !== null) return;
    this.duckMusic(6000);
    this.phonkStep = 0;
    const stepMs = 214; // 140 BPM 8th-note Phonk / Funk Chess Edit grid
    const tick = () => {
      if (this.musicMuted || this.sfxMuted) return;
      try {
        const ctx = (Howler.ctx as AudioContext | undefined) ?? null;
        if (!ctx) return;
        if (ctx.state === 'suspended') void ctx.resume();
        const now = ctx.currentTime;
        const step = this.phonkStep % 8;
        this.phonkStep += 1;

        // Heavy 808 Sub-Bass Kick on 0, 3, 6
        if (step === 0 || step === 3 || step === 6) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(118, now);
          osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
          gain.gain.setValueAtTime(0.26 * Math.max(0.25, this.musicVolume), now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.17);
        }

        // Phonk metallic cowbell syncopation on 2, 4, 7
        if (step === 2 || step === 4 || step === 7) {
          for (const freq of [540, 810]) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.055 * Math.max(0.25, this.musicVolume), now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.09);
          }
        }
      } catch {
        // Ignore WebAudio errors
      }
    };
    tick();
    this.phonkTimer = window.setInterval(tick, stepMs);
  }

  public stopPhonkEditGroove(): void {
    if (this.phonkTimer !== null) {
      window.clearInterval(this.phonkTimer);
      this.phonkTimer = null;
    }
  }

  public playPhonkDrop(): void {
    if (this.sfxMuted) return;
    this.playSfx('brilliant', 0.95, 1.0);
    try {
      const ctx = (Howler.ctx as AudioContext | undefined) ?? null;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.24 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // Ignore WebAudio errors
    }
  }
}

export const audioEngine = new AudioEngine();

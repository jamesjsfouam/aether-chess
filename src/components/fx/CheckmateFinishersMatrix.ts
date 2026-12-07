import gsap from 'gsap';
import confetti from 'canvas-confetti';
import * as Tone from 'tone';
import type { FactionId, PieceType } from '../../engine/types';

export type PlayableFaction = Exclude<FactionId, 'classic'>;

export interface Point2D {
  x: number;
  y: number;
}

export type CameraMoveKind =
  | 'barrel_roll_360'
  | 'dolly_zoom'
  | 'dutch_angle_180'
  | 'invert_flash'
  | 'violent_shake'
  | 'orbit_whip';

export interface FinisherSpec {
  id: string;
  faction: PlayableFaction;
  pieceType: PieceType;
  title: string;
  reference: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  cameraShakePx: number;
  cameraMove: CameraMoveKind;
  renderCanvas: (
    ctx: CanvasRenderingContext2D,
    p: number,
    kingPos: Point2D,
    atkPos: Point2D
  ) => void;
  playAudio: () => Promise<void>;
}

async function ensureTone(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
    return true;
  } catch {
    return false;
  }
}

function disposeLater(node: { dispose: () => void }, ms = 1900) {
  window.setTimeout(() => {
    try {
      node.dispose();
    } catch {
      // Ignore already disposed
    }
  }, ms);
}

// ============================================================================
// 18 MULTIVERSE GAMER CHECKMATE FINISHERS (6 FUTURE + 6 MEDIEVAL + 6 ALIEN)
// ============================================================================

export const FINISHER_REGISTRY: Record<PlayableFaction, Record<PieceType, FinisherSpec>> = {
  // --------------------------------------------------------------------------
  // A. IMPERIO DEL FUTURO (Sci-Fi / Shooter / Cyberpunk)
  // --------------------------------------------------------------------------
  future: {
    p: {
      id: 'future_p',
      faction: 'future',
      pieceType: 'p',
      title: 'Tracer Recall // Time Loop',
      reference: 'Overwatch',
      subtitle: 'Crono-Peón · Imperio del Futuro',
      primaryColor: '#38bdf8',
      secondaryColor: '#e0f2fe',
      cameraShakePx: 7,
      cameraMove: 'orbit_whip',
      renderCanvas(ctx, p, kingPos) {
        // Chronological blue rewind scanlines
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const y = ((i * 105 - p * 420) % 800 + 800) % 800;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(800, y);
          ctx.stroke();
        }
        // Triple blink silhouettes around King
        const blinks = [
          { x: kingPos.x - 90, y: kingPos.y - 30 },
          { x: kingPos.x + 90, y: kingPos.y - 30 },
          { x: kingPos.x, y: kingPos.y + 75 },
        ];
        blinks.forEach((b, idx) => {
          if (p > idx * 0.16) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3;
            ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
            ctx.beginPath();
            ctx.arc(b.x, b.y, 18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(kingPos.x, kingPos.y);
            ctx.stroke();
          }
        });
        // Pulse bomb freeze ring
        if (p > 0.5) {
          const bp = (p - 0.5) / 0.5;
          ctx.fillStyle = `rgba(56, 189, 248, ${0.42 * (1 - bp)})`;
          ctx.beginPath();
          ctx.arc(kingPos.x, kingPos.y, 18 + bp * 120, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const synth = new Tone.Synth({ oscillator: { type: 'sawtooth' } }).toDestination();
        synth.volume.value = -13;
        synth.triggerAttackRelease('E5', '16n', now);
        synth.frequency.exponentialRampToValueAtTime(1400, now + 0.18);
        const pulse = new Tone.MembraneSynth().toDestination();
        pulse.volume.value = -9;
        pulse.triggerAttackRelease('C2', '8n', now + 0.25);
        disposeLater(synth);
        disposeLater(pulse);
      },
    },

    n: {
      id: 'future_n',
      faction: 'future',
      pieceType: 'n',
      title: 'Portales de Aperture',
      reference: 'Portal 2',
      subtitle: 'Caballo Warp · Imperio del Futuro',
      primaryColor: '#38bdf8',
      secondaryColor: '#f97316',
      cameraShakePx: 9,
      cameraMove: 'dolly_zoom',
      renderCanvas(ctx, p, kingPos, atkPos) {
        ctx.save();
        // Blue entry portal on Knight square
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.8) * 4);
        ctx.beginPath();
        ctx.ellipse(atkPos.x, atkPos.y, 34, 14, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Orange exit portal right above enemy King
        ctx.strokeStyle = '#f97316';
        ctx.shadowColor = '#f97316';
        ctx.beginPath();
        ctx.ellipse(kingPos.x, kingPos.y - 88, 38, 14, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Terminal velocity drop trail
        if (p > 0.25) {
          const dp = Math.min(1, (p - 0.25) / 0.45);
          const curY = kingPos.y - 88 + dp * 88;
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(kingPos.x, kingPos.y - 88);
          ctx.lineTo(kingPos.x, curY);
          ctx.stroke();
        }
        if (p > 0.65) {
          const sp = (p - 0.65) / 0.35;
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 7 * (1 - sp);
          ctx.beginPath();
          ctx.arc(kingPos.x, kingPos.y, 18 + sp * 150, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const fm = new Tone.FMSynth({ harmonicity: 3.5, modulationIndex: 12 }).toDestination();
        fm.volume.value = -12;
        fm.triggerAttackRelease('C5', '16n', now);
        fm.triggerAttackRelease('G5', '16n', now + 0.14);
        const drop = new Tone.MembraneSynth().toDestination();
        drop.volume.value = -8;
        drop.triggerAttackRelease('D1', '4n', now + 0.35);
        disposeLater(fm);
        disposeLater(drop);
      },
    },

    b: {
      id: 'future_b',
      faction: 'future',
      pieceType: 'b',
      title: '360 No-Scope // Killcam',
      reference: 'Call of Duty',
      subtitle: 'Alfil Prisma · Imperio del Futuro',
      primaryColor: '#00f0ff',
      secondaryColor: '#ffffff',
      cameraShakePx: 8,
      cameraMove: 'barrel_roll_360',
      renderCanvas(ctx, p, kingPos, atkPos) {
        ctx.save();
        // Sniper reticle locking onto King
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = Math.max(0, 1 - p * 0.85);
        const r = 68 - Math.min(1, p * 1.8) * 34;
        ctx.beginPath();
        ctx.arc(kingPos.x, kingPos.y, r, 0, Math.PI * 2);
        ctx.moveTo(kingPos.x - r - 12, kingPos.y);
        ctx.lineTo(kingPos.x + r + 12, kingPos.y);
        ctx.moveTo(kingPos.x, kingPos.y - r - 12);
        ctx.lineTo(kingPos.x, kingPos.y + r + 12);
        ctx.stroke();

        // Ricochet beam + white X hitmarker
        if (p > 0.35) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(atkPos.x, atkPos.y);
          ctx.lineTo(40, kingPos.y * 0.5);
          ctx.lineTo(kingPos.x, kingPos.y);
          ctx.stroke();

          // Classic white X hitmarker
          ctx.lineWidth = 4;
          for (const [dx, dy] of [
            [-16, -16],
            [16, -16],
            [-16, 16],
            [16, 16],
          ]) {
            ctx.beginPath();
            ctx.moveTo(kingPos.x + dx * 0.35, kingPos.y + dy * 0.35);
            ctx.lineTo(kingPos.x + dx, kingPos.y + dy);
            ctx.stroke();
          }
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const hit = new Tone.NoiseSynth({ noise: { type: 'white' } }).toDestination();
        hit.volume.value = -11;
        hit.triggerAttackRelease('32n', now + 0.18);
        const ping = new Tone.Synth({ oscillator: { type: 'sine' } }).toDestination();
        ping.volume.value = -10;
        ping.triggerAttackRelease('A6', '32n', now + 0.22);
        disposeLater(hit);
        disposeLater(ping);
      },
    },

    r: {
      id: 'future_r',
      faction: 'future',
      pieceType: 'r',
      title: 'Orbital Laser // Stratagem',
      reference: 'Helldivers 2',
      subtitle: 'Torre Aniquilador · Imperio del Futuro',
      primaryColor: '#06b6d4',
      secondaryColor: '#fbbf24',
      cameraShakePx: 14,
      cameraMove: 'violent_shake',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        // Stratagem directional prompt above King
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.55) * 2.5);
        ctx.fillText('^  >  v  v  v', kingPos.x, Math.max(36, kingPos.y - 72));

        // Massive Orbital Laser Beam
        if (p > 0.25) {
          const bp = (p - 0.25) / 0.75;
          ctx.fillStyle = 'rgba(6, 182, 212, 0.65)';
          ctx.shadowColor = '#06b6d4';
          ctx.shadowBlur = 32;
          ctx.globalAlpha = Math.max(0, 1 - bp * 0.8);
          ctx.fillRect(kingPos.x - 34, 0, 68, kingPos.y + 30);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(kingPos.x - 12, 0, 24, kingPos.y + 20);
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const beeps = new Tone.Synth({ oscillator: { type: 'square' } }).toDestination();
        beeps.volume.value = -16;
        ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => {
          beeps.triggerAttackRelease(n, '32n', now + i * 0.045);
        });
        const boom = new Tone.NoiseSynth({ noise: { type: 'brown' } }).toDestination();
        boom.volume.value = -7;
        boom.triggerAttackRelease('4n', now + 0.2);
        disposeLater(beeps);
        disposeLater(boom);
      },
    },

    q: {
      id: 'future_q',
      faction: 'future',
      pieceType: 'q',
      title: 'Ultimate Void // Singularity',
      reference: 'Valorant + Mass Effect',
      subtitle: 'Dama Singularidad · Imperio del Futuro',
      primaryColor: '#00f0ff',
      secondaryColor: '#fbbf24',
      cameraShakePx: 11,
      cameraMove: 'dolly_zoom',
      renderCanvas(ctx, p, kingPos) {
        const radius = p < 0.72 ? 12 + p * 85 : Math.max(2, 74 * (1 - (p - 0.72) / 0.28));
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(kingPos.x, kingPos.y, radius * 2.1, radius * 0.6, p * 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(kingPos.x, kingPos.y, radius * 1.5, radius * 0.42, -p * 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(kingPos.x, kingPos.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (p > 0.75) {
          ctx.fillStyle = `rgba(255,255,255,${(1 - (p - 0.75) / 0.25) * 0.75})`;
          ctx.fillRect(0, 0, 800, 800);
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const drop = new Tone.Synth({ oscillator: { type: 'sine' } }).toDestination();
        drop.volume.value = -8;
        drop.triggerAttackRelease('A3', '4n', now);
        drop.frequency.exponentialRampToValueAtTime(34, now + 0.45);
        disposeLater(drop);
      },
    },

    k: {
      id: 'future_k',
      faction: 'future',
      pieceType: 'k',
      title: 'Hacking Mini-Game // Override',
      reference: 'Watch Dogs + Cyberpunk',
      subtitle: 'Rey Arquitecto · Imperio del Futuro',
      primaryColor: '#38bdf8',
      secondaryColor: '#fbbf24',
      cameraShakePx: 7,
      cameraMove: 'invert_flash',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 14px monospace';
        ctx.globalAlpha = Math.max(0, 1 - p * 0.75);
        ctx.fillText('SYSTEM BREACH // KING_OVERRIDE', 36, 56);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('ACCESS_GRANTED [0xFF42]', 36, 78);

        const half = 95 - Math.min(1, p * 1.3) * 60;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(kingPos.x - half, kingPos.y - half, half * 2, half * 2);
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const poly = new Tone.PolySynth(Tone.Synth).toDestination();
        poly.volume.value = -14;
        ['C5', 'Eb5', 'G5', 'Bb5', 'C6'].forEach((n, i) => {
          poly.triggerAttackRelease(n, '32n', now + i * 0.05);
        });
        disposeLater(poly);
      },
    },
  },

  // --------------------------------------------------------------------------
  // B. REINO MEDIEVAL (RPG / Acción / Fantasía Épica)
  // --------------------------------------------------------------------------
  medieval: {
    p: {
      id: 'medieval_p',
      faction: 'medieval',
      pieceType: 'p',
      title: 'Creeper // TNT Ambush',
      reference: 'Minecraft',
      subtitle: 'Peón Escalador · Reino Medieval',
      primaryColor: '#ef4444',
      secondaryColor: '#f8fafc',
      cameraShakePx: 12,
      cameraMove: 'violent_shake',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        if (p < 0.55) {
          // Flashing red/white TNT block
          const flash = Math.floor(p * 14) % 2 === 0;
          ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 3;
          ctx.fillRect(kingPos.x - 24, kingPos.y - 24, 48, 48);
          ctx.strokeRect(kingPos.x - 24, kingPos.y - 24, 48, 48);
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('TNT', kingPos.x, kingPos.y + 5);
        } else {
          // Cubic debris explosion
          const ep = (p - 0.55) / 0.45;
          ctx.globalAlpha = 1 - ep;
          for (let i = 0; i < 14; i++) {
            const ang = (i / 14) * Math.PI * 2;
            const d = ep * 145;
            ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f8fafc';
            ctx.fillRect(
              kingPos.x + Math.cos(ang) * d - 8,
              kingPos.y + Math.sin(ang) * d - 8,
              16,
              16
            );
          }
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const hiss = new Tone.NoiseSynth({ noise: { type: 'white' } }).toDestination();
        hiss.volume.value = -16;
        hiss.triggerAttackRelease('8n', now);
        const boom = new Tone.MembraneSynth().toDestination();
        boom.volume.value = -6;
        boom.triggerAttackRelease('C1', '4n', now + 0.25);
        disposeLater(hiss);
        disposeLater(boom);
      },
    },

    n: {
      id: 'medieval_n',
      faction: 'medieval',
      pieceType: 'n',
      title: 'FUS RO DAH! // Dragonborn',
      reference: 'Skyrim',
      subtitle: 'Caballo Templario · Reino Medieval',
      primaryColor: '#fbbf24',
      secondaryColor: '#e0f2fe',
      cameraShakePx: 11,
      cameraMove: 'dolly_zoom',
      renderCanvas(ctx, p, kingPos, atkPos) {
        ctx.save();
        const dx = kingPos.x - atkPos.x;
        const dy = kingPos.y - atkPos.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / len;
        const uy = dy / len;
        // Expanding Shout shockwave rings along vector
        for (let i = 0; i < 4; i++) {
          const prog = Math.max(0, Math.min(1, p * 1.4 - i * 0.14));
          const sx = atkPos.x + dx * prog;
          const sy = atkPos.y + dy * prog;
          ctx.strokeStyle = i % 2 === 0 ? '#e0f2fe' : '#fbbf24';
          ctx.lineWidth = 6 * (1 - prog * 0.5);
          ctx.globalAlpha = Math.max(0, 1 - p * 0.85);
          ctx.beginPath();
          ctx.arc(sx, sy, 18 + prog * 55, Math.atan2(uy, ux) - 0.9, Math.atan2(uy, ux) + 0.9);
          ctx.stroke();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const shout = new Tone.MembraneSynth().toDestination();
        shout.volume.value = -7;
        shout.triggerAttackRelease('G1', '8n', now);
        shout.triggerAttackRelease('D1', '4n', now + 0.12);
        disposeLater(shout);
      },
    },

    b: {
      id: 'medieval_b',
      faction: 'medieval',
      pieceType: 'b',
      title: 'Judgement // Limit Break',
      reference: 'Final Fantasy',
      subtitle: 'Alfil Inquisidor · Reino Medieval',
      primaryColor: '#fef08a',
      secondaryColor: '#f97316',
      cameraShakePx: 9,
      cameraMove: 'dutch_angle_180',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * 0.8);
        // Diagonal JRPG screen slash
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, 800);
        ctx.lineTo(800, 0);
        ctx.stroke();

        // Sacred cross pillars
        ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.fillRect(kingPos.x - 14, kingPos.y - 160, 28, 320);
        ctx.fillRect(kingPos.x - 160, kingPos.y - 14, 320, 28);

        // 9999! Critical Damage Pop
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.font = '900 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('9999!', kingPos.x, kingPos.y - 40 - p * 35);
        ctx.fillText('9999!', kingPos.x, kingPos.y - 40 - p * 35);
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const choir = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sawtooth' },
        }).toDestination();
        choir.volume.value = -14;
        choir.triggerAttackRelease(['D4', 'F#4', 'A4', 'D5'], '4n', now);
        disposeLater(choir);
      },
    },

    r: {
      id: 'medieval_r',
      faction: 'medieval',
      pieceType: 'r',
      title: 'Tactical Nuke // MW2',
      reference: 'Call of Duty MW2',
      subtitle: 'Torre Baluarte · Reino Medieval',
      primaryColor: '#f97316',
      secondaryColor: '#fef08a',
      cameraShakePx: 15,
      cameraMove: 'violent_shake',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        if (p < 0.45) {
          const num = p < 0.15 ? '3' : p < 0.3 ? '2' : '1';
          ctx.fillStyle = '#fbbf24';
          ctx.font = '900 54px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(num, kingPos.x, kingPos.y - 36);
        } else {
          const np = (p - 0.45) / 0.55;
          ctx.fillStyle = `rgba(254, 240, 138, ${0.72 * (1 - np)})`;
          ctx.beginPath();
          ctx.arc(kingPos.x, kingPos.y, 24 + np * 360, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const alarm = new Tone.Synth({ oscillator: { type: 'sawtooth' } }).toDestination();
        alarm.volume.value = -15;
        alarm.triggerAttackRelease('A4', '16n', now);
        alarm.triggerAttackRelease('A4', '16n', now + 0.15);
        const nuke = new Tone.NoiseSynth({ noise: { type: 'brown' } }).toDestination();
        nuke.volume.value = -6;
        nuke.triggerAttackRelease('2n', now + 0.3);
        disposeLater(alarm);
        disposeLater(nuke);
      },
    },

    q: {
      id: 'medieval_q',
      faction: 'medieval',
      pieceType: 'q',
      title: 'Waterfowl Dance // Blade Barrage',
      reference: 'Elden Ring',
      subtitle: 'Dama Valquiria · Reino Medieval',
      primaryColor: '#fbbf24',
      secondaryColor: '#f8fafc',
      cameraShakePx: 10,
      cameraMove: 'orbit_whip',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.78) * 4);
        // Spherical flurry of golden slashes
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2 + p * 8;
          const r = 68;
          ctx.strokeStyle = i % 2 === 0 ? '#fbbf24' : '#f8fafc';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(kingPos.x + Math.cos(ang) * r, kingPos.y + Math.sin(ang) * r);
          ctx.lineTo(kingPos.x - Math.cos(ang + 0.4) * r, kingPos.y - Math.sin(ang + 0.4) * r);
          ctx.stroke();
        }
        if (p > 0.65) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(0, kingPos.y);
          ctx.lineTo(800, kingPos.y);
          ctx.stroke();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const metal = new Tone.MetalSynth({ resonance: 4200 }).toDestination();
        metal.volume.value = -16;
        for (let i = 0; i < 6; i++) {
          metal.triggerAttackRelease('32n', now + i * 0.045);
        }
        disposeLater(metal);
      },
    },

    k: {
      id: 'medieval_k',
      faction: 'medieval',
      pieceType: 'k',
      title: 'Excalibur // Saber Artoria',
      reference: 'Fate',
      subtitle: 'Rey Monarca · Reino Medieval',
      primaryColor: '#fbbf24',
      secondaryColor: '#fef08a',
      cameraShakePx: 11,
      cameraMove: 'dolly_zoom',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.78) * 4);
        // Vertical charge pillar + horizontal royal torrent
        ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.fillRect(kingPos.x - 22, 0, 44, kingPos.y + 30);
        if (p > 0.35) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
          ctx.fillRect(0, kingPos.y - 26, 800, 52);
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const brass = new Tone.PolySynth(Tone.Synth).toDestination();
        brass.volume.value = -13;
        brass.triggerAttackRelease(['G4', 'B4', 'D5', 'G5'], '4n', now);
        disposeLater(brass);
      },
    },
  },

  // --------------------------------------------------------------------------
  // C. ENJAMBRE ALIENÍGENA (Sci-Fi Horror / Arcade / Anime)
  // --------------------------------------------------------------------------
  alien: {
    p: {
      id: 'alien_p',
      faction: 'alien',
      pieceType: 'p',
      title: 'Emergency Meeting // Impostor',
      reference: 'Among Us',
      subtitle: 'Peón Parásito · Enjambre Alienígena',
      primaryColor: '#ef4444',
      secondaryColor: '#34d399',
      cameraShakePx: 9,
      cameraMove: 'invert_flash',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        // Red SABOTAGE banner
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(0, 0, 800, 800);
        ctx.fillStyle = '#ef4444';
        ctx.font = '900 30px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SABOTAGE // IMPOSTOR', 400, 66);

        // Razor silhouette slash
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 10 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(kingPos.x - 80, kingPos.y + 40);
        ctx.lineTo(kingPos.x + 80, kingPos.y - 40);
        ctx.stroke();
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const stab = new Tone.FMSynth({ harmonicity: 8, modulationIndex: 20 }).toDestination();
        stab.volume.value = -11;
        stab.triggerAttackRelease('C5', '32n', now);
        stab.triggerAttackRelease('C2', '8n', now + 0.08);
        disposeLater(stab);
      },
    },

    n: {
      id: 'alien_n',
      faction: 'alien',
      pieceType: 'n',
      title: 'Scorpion GET OVER HERE!',
      reference: 'Mortal Kombat',
      subtitle: 'Caballo Cambiaformas · Enjambre Alienígena',
      primaryColor: '#22c55e',
      secondaryColor: '#facc15',
      cameraShakePx: 11,
      cameraMove: 'orbit_whip',
      renderCanvas(ctx, p, kingPos, atkPos) {
        const hp = Math.min(1, p * 1.6);
        const hx = atkPos.x + (kingPos.x - atkPos.x) * hp;
        const hy = atkPos.y + (kingPos.y - atkPos.y) * hp;
        ctx.save();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 6;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.8) * 4);
        ctx.beginPath();
        ctx.moveTo(atkPos.x, atkPos.y);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = '#facc15';
        ctx.font = '900 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GET OVER HERE!', 400, 72);
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const fm = new Tone.FMSynth({ harmonicity: 5, modulationIndex: 15 }).toDestination();
        fm.volume.value = -12;
        fm.triggerAttackRelease('G4', '16n', now);
        fm.triggerAttackRelease('D2', '8n', now + 0.16);
        disposeLater(fm);
      },
    },

    b: {
      id: 'alien_b',
      faction: 'alien',
      pieceType: 'b',
      title: 'Hollow Purple // Tecnica Maldita',
      reference: 'Jujutsu Kaisen',
      subtitle: 'Alfil Psíquico · Enjambre Alienígena',
      primaryColor: '#a855f7',
      secondaryColor: '#38bdf8',
      cameraShakePx: 12,
      cameraMove: 'dolly_zoom',
      renderCanvas(ctx, p, kingPos, atkPos) {
        ctx.save();
        if (p < 0.42) {
          const merge = p / 0.42;
          // Blue + Red spheres merging
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(atkPos.x - 45 * (1 - merge), atkPos.y, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(atkPos.x + 45 * (1 - merge), atkPos.y, 20, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Giant Hollow Purple sphere erasing path to King
          const tp = (p - 0.42) / 0.58;
          const bx = atkPos.x + (kingPos.x - atkPos.x) * tp;
          const by = atkPos.y + (kingPos.y - atkPos.y) * tp;
          ctx.fillStyle = '#a855f7';
          ctx.shadowColor = '#c084fc';
          ctx.shadowBlur = 32;
          ctx.beginPath();
          ctx.arc(bx, by, 38 + tp * 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const poly = new Tone.PolySynth(Tone.Synth).toDestination();
        poly.volume.value = -12;
        poly.triggerAttackRelease(['Eb4', 'G4', 'Bb4', 'D5'], '4n', now);
        disposeLater(poly);
      },
    },

    r: {
      id: 'alien_r',
      faction: 'alien',
      pieceType: 'r',
      title: 'Kraken // Abyssal Leviathan',
      reference: 'Subnautica',
      subtitle: 'Torre Leviatán · Enjambre Alienígena',
      primaryColor: '#10b981',
      secondaryColor: '#06b6d4',
      cameraShakePx: 10,
      cameraMove: 'dutch_angle_180',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        ctx.fillStyle = `rgba(6, 78, 59, ${0.35 * (1 - p)})`;
        ctx.fillRect(0, 0, 800, 800);
        // 4 giant tentacles from corners wrapping King
        const corners = [
          [0, 0],
          [800, 0],
          [0, 800],
          [800, 800],
        ];
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        for (const [cx, cy] of corners) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(
            (cx + kingPos.x) / 2 + Math.sin(p * 10) * 40,
            (cy + kingPos.y) / 2,
            kingPos.x,
            kingPos.y
          );
          ctx.stroke();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const am = new Tone.AMSynth().toDestination();
        am.volume.value = -10;
        am.triggerAttackRelease('C2', '4n', now);
        disposeLater(am);
      },
    },

    q: {
      id: 'alien_q',
      faction: 'alien',
      pieceType: 'q',
      title: 'Zerg Rush // Omega Beam',
      reference: 'StarCraft + Metroid',
      subtitle: 'Reina Colmena · Enjambre Alienígena',
      primaryColor: '#34d399',
      secondaryColor: '#a855f7',
      cameraShakePx: 11,
      cameraMove: 'barrel_roll_360',
      renderCanvas(ctx, p, kingPos) {
        ctx.save();
        const dist = (1 - Math.min(1, p * 1.3)) * 165;
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + p * 7;
          ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#a855f7';
          ctx.beginPath();
          ctx.arc(kingPos.x + Math.cos(ang) * dist, kingPos.y + Math.sin(ang) * dist, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const poly = new Tone.PolySynth(Tone.Synth).toDestination();
        poly.volume.value = -13;
        poly.triggerAttackRelease(['C4', 'Eb4', 'Gb4', 'A4'], '8n', now);
        disposeLater(poly);
      },
    },

    k: {
      id: 'alien_k',
      faction: 'alien',
      pieceType: 'k',
      title: 'Soul Harvest // Your Soul is Mine',
      reference: 'Mortal Kombat + Hades',
      subtitle: 'Rey Overmind · Enjambre Alienígena',
      primaryColor: '#34d399',
      secondaryColor: '#c084fc',
      cameraShakePx: 9,
      cameraMove: 'invert_flash',
      renderCanvas(ctx, p, kingPos, atkPos) {
        ctx.save();
        const ox = kingPos.x + (atkPos.x - kingPos.x) * p;
        const oy = kingPos.y + (atkPos.y - kingPos.y) * p;
        ctx.fillStyle = '#34d399';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(ox, oy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      async playAudio() {
        if (!(await ensureTone())) return;
        const now = Tone.now();
        const am = new Tone.AMSynth().toDestination();
        am.volume.value = -11;
        am.triggerAttackRelease('G2', '4n', now);
        disposeLater(am);
      },
    },
  },
};

export function getFinisherSpec(faction: FactionId, pieceType: PieceType): FinisherSpec {
  const effectiveFaction: PlayableFaction = faction === 'classic' ? 'future' : faction;
  return FINISHER_REGISTRY[effectiveFaction][pieceType];
}

export function runStageCameraMove(
  boardContainer: HTMLElement | null,
  moveKind: CameraMoveKind,
  shakePx: number
): void {
  if (!boardContainer) return;
  gsap.killTweensOf(boardContainer);
  gsap.set(boardContainer, { rotation: 0, scale: 1, x: 0, y: 0, filter: 'none' });

  switch (moveKind) {
    case 'barrel_roll_360':
      gsap.to(boardContainer, {
        rotation: 360,
        scale: 1.04,
        duration: 0.9,
        ease: 'power3.inOut',
        onComplete: () => gsap.set(boardContainer, { rotation: 0, scale: 1 }),
      });
      break;
    case 'dolly_zoom':
      gsap.fromTo(
        boardContainer,
        { scale: 1.14 },
        { scale: 1, duration: 0.85, ease: 'power3.out' }
      );
      break;
    case 'dutch_angle_180':
      gsap.to(boardContainer, {
        rotation: -14,
        scale: 1.05,
        duration: 0.45,
        yoyo: true,
        repeat: 1,
        ease: 'power2.inOut',
        onComplete: () => gsap.set(boardContainer, { rotation: 0, scale: 1 }),
      });
      break;
    case 'invert_flash':
      gsap.fromTo(
        boardContainer,
        { filter: 'invert(1) contrast(1.4)', scale: 1.03 },
        { filter: 'none', scale: 1, duration: 0.38, ease: 'power2.out' }
      );
      break;
    case 'orbit_whip':
      gsap.fromTo(
        boardContainer,
        { rotation: 10, x: -shakePx },
        { rotation: 0, x: 0, duration: 0.55, ease: 'elastic.out(1.1, 0.35)' }
      );
      break;
    case 'violent_shake':
    default:
      gsap.fromTo(
        boardContainer,
        { x: -shakePx, y: shakePx * 0.7 },
        { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.25)' }
      );
      break;
  }
}

export function triggerCheckmateFinisherFX(
  faction: FactionId,
  pieceType: PieceType,
  boardContainer: HTMLElement | null
): FinisherSpec {
  const spec = getFinisherSpec(faction, pieceType);
  void spec.playAudio();
  runStageCameraMove(boardContainer, spec.cameraMove, spec.cameraShakePx);

  if (typeof window !== 'undefined') {
    try {
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { y: 0.55 },
        colors: [spec.primaryColor, spec.secondaryColor, '#f8fafc'],
        disableForReducedMotion: true,
      });
    } catch {
      // Ignore in headless environments
    }
  }

  return spec;
}

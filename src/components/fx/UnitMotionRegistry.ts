import * as Tone from 'tone';
import type { FactionId, PieceType } from '../../engine/types';

export type PlayableFaction = Exclude<FactionId, 'classic'>;

export interface UnitPoint {
  x: number;
  y: number;
}

export type MoveMotionStyle =
  | 'afterimage'
  | 'warp_portal'
  | 'laser_glide'
  | 'thruster_heavy'
  | 'gravity_float'
  | 'hex_scan'
  | 'tilt_slash'
  | 'cavalry_arc'
  | 'ember_glide'
  | 'seismic_fortress'
  | 'valkyrie_spin'
  | 'crown_march'
  | 'acid_hop'
  | 'phase_submerge'
  | 'psychic_levitate'
  | 'slime_crawl'
  | 'hive_orbit'
  | 'dark_phase';

export interface UnitMotionSpec {
  id: string;
  name: string;
  faction: PlayableFaction;
  pieceType: PieceType;
  moveStyle: MoveMotionStyle;
  primaryColor: string;
  secondaryColor: string;
  durationMs: number;
  renderMoveCanvas: (
    ctx: CanvasRenderingContext2D,
    p: number,
    from: UnitPoint,
    to: UnitPoint,
    isCapture: boolean
  ) => void;
  renderAbilityCanvas: (
    ctx: CanvasRenderingContext2D,
    p: number,
    from: UnitPoint,
    to: UnitPoint
  ) => void;
  playUnitAudio: (mode: 'move' | 'capture' | 'ability') => Promise<void>;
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

function disposeLater(node: { dispose: () => void }, ms = 1200) {
  window.setTimeout(() => {
    try {
      node.dispose();
    } catch {
      // Ignore
    }
  }, ms);
}

function createProceduralAudio(
  faction: PlayableFaction,
  pieceType: PieceType
): (mode: 'move' | 'capture' | 'ability') => Promise<void> {
  const isLight = pieceType === 'p' || pieceType === 'b';
  const isKnight = pieceType === 'n';

  return async (mode) => {
    if (!(await ensureTone())) return;
    const now = Tone.now();

    if (faction === 'future') {
      const fm = new Tone.FMSynth({
        harmonicity: isLight ? 4.5 : isKnight ? 3.0 : 1.8,
        modulationIndex: mode === 'ability' ? 14 : 6,
      }).toDestination();
      fm.volume.value = mode === 'move' ? -22 : -15;
      const baseNote = isLight ? 'G5' : isKnight ? 'D5' : 'C4';
      fm.triggerAttackRelease(baseNote, mode === 'ability' ? '16n' : '32n', now);
      if (mode !== 'move') {
        fm.triggerAttackRelease(isLight ? 'D6' : 'G4', '32n', now + 0.055);
      }
      disposeLater(fm);
      return;
    }

    if (faction === 'medieval') {
      if (isKnight || mode === 'capture') {
        const drum = new Tone.MembraneSynth().toDestination();
        drum.volume.value = mode === 'move' ? -20 : -13;
        drum.triggerAttackRelease(isLight ? 'D3' : 'G2', '32n', now);
        disposeLater(drum);
      } else {
        const metal = new Tone.MetalSynth({
          resonance: isLight ? 3600 : 1800,
        }).toDestination();
        metal.volume.value = mode === 'move' ? -24 : -17;
        metal.triggerAttackRelease('32n', now);
        disposeLater(metal);
      }
      return;
    }

    // Alien bio-organic timbre
    const am = new Tone.AMSynth({
      harmonicity: isLight ? 2.5 : 1.3,
    }).toDestination();
    am.volume.value = mode === 'move' ? -22 : -14;
    const note = isLight ? 'Eb5' : isKnight ? 'Bb4' : 'Eb3';
    am.triggerAttackRelease(note, mode === 'ability' ? '16n' : '32n', now);
    disposeLater(am);
  };
}

function lerpPt(a: UnitPoint, b: UnitPoint, t: number): UnitPoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export const UNIT_ANIMATIONS: Record<PlayableFaction, Record<PieceType, UnitMotionSpec>> = {
  // --------------------------------------------------------------------------
  // A. IMPERIO DEL FUTURO (6 Coreografías Cibernéticas)
  // --------------------------------------------------------------------------
  future: {
    p: {
      id: 'unit_future_p',
      name: 'Crono-Peón',
      faction: 'future',
      pieceType: 'p',
      moveStyle: 'afterimage',
      primaryColor: '#38bdf8',
      secondaryColor: '#e0f2fe',
      durationMs: 580,
      renderMoveCanvas(ctx, p, from, to) {
        ctx.save();
        for (const lag of [0.22, 0.45]) {
          const tp = Math.max(0, p - lag);
          const pos = lerpPt(from, to, tp);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.55 * (1 - p);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3 * (1 - p);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 16 + p * 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('future', 'p'),
    },

    n: {
      id: 'unit_future_n',
      name: 'Caballo Warp',
      faction: 'future',
      pieceType: 'n',
      moveStyle: 'warp_portal',
      primaryColor: '#22d3ee',
      secondaryColor: '#f472b6',
      durationMs: 650,
      renderMoveCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(from.x, from.y, 14 + p * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(to.x, to.y, 38 - p * 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo((from.x + to.x) / 2, Math.min(from.y, to.y) - 60, to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('future', 'n'),
    },

    b: {
      id: 'unit_future_b',
      name: 'Alfil Prisma',
      faction: 'future',
      pieceType: 'b',
      moveStyle: 'laser_glide',
      primaryColor: '#00f0ff',
      secondaryColor: '#e0f2fe',
      durationMs: 600,
      renderMoveCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.85 * (1 - p);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 4 * (1 - p * 0.4);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('future', 'b'),
    },

    r: {
      id: 'unit_future_r',
      name: 'Torre Aniquilador',
      faction: 'future',
      pieceType: 'r',
      moveStyle: 'thruster_heavy',
      primaryColor: '#06b6d4',
      secondaryColor: '#fbbf24',
      durationMs: 650,
      renderMoveCanvas(ctx, p, from, to) {
        const cur = lerpPt(from, to, p);
        ctx.save();
        ctx.fillStyle = 'rgba(6, 182, 212, 0.55)';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(cur.x, cur.y + 14, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 10 * (1 - p * 0.5);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('future', 'r'),
    },

    q: {
      id: 'unit_future_q',
      name: 'Dama Singularidad',
      faction: 'future',
      pieceType: 'q',
      moveStyle: 'gravity_float',
      primaryColor: '#38bdf8',
      secondaryColor: '#fbbf24',
      durationMs: 620,
      renderMoveCanvas(ctx, p, from, to, isCapture) {
        const cur = lerpPt(from, to, p);
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.ellipse(cur.x, cur.y, 28, 11, p * 4, 0, Math.PI * 2);
        ctx.stroke();
        if (isCapture) {
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.arc(to.x, to.y, 18 * (1 - p), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 44 * (1 - p * 0.5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('future', 'q'),
    },

    k: {
      id: 'unit_future_k',
      name: 'Rey Arquitecto',
      faction: 'future',
      pieceType: 'k',
      moveStyle: 'hex_scan',
      primaryColor: '#38bdf8',
      secondaryColor: '#f8fafc',
      durationMs: 600,
      renderMoveCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 1 - p;
        const r = 18 + p * 28;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const hx = to.x + Math.cos(ang) * r;
          const hy = to.y + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.strokeRect(to.x - 36, to.y - 36, 72, 72);
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('future', 'k'),
    },
  },

  // --------------------------------------------------------------------------
  // B. REINO MEDIEVAL (6 Coreografías de Armería)
  // --------------------------------------------------------------------------
  medieval: {
    p: {
      id: 'unit_medieval_p',
      name: 'Peón Escalador',
      faction: 'medieval',
      pieceType: 'p',
      moveStyle: 'tilt_slash',
      primaryColor: '#fbbf24',
      secondaryColor: '#e2e8f0',
      durationMs: 580,
      renderMoveCanvas(ctx, p, _from, to, isCapture) {
        if (!isCapture) return;
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(to.x - 28, to.y - 28);
        ctx.lineTo(to.x + 28, to.y + 28);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 14 + p * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('medieval', 'p'),
    },

    n: {
      id: 'unit_medieval_n',
      name: 'Caballo Templario',
      faction: 'medieval',
      pieceType: 'n',
      moveStyle: 'cavalry_arc',
      primaryColor: '#f59e0b',
      secondaryColor: '#fef08a',
      durationMs: 680,
      renderMoveCanvas(ctx, p, _from, to) {
        if (p < 0.55) return;
        const rp = (p - 0.55) / 0.45;
        ctx.save();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4 * (1 - rp);
        ctx.globalAlpha = 1 - rp;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 12 + rp * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 6 * (1 - p * 0.5);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('medieval', 'n'),
    },

    b: {
      id: 'unit_medieval_b',
      name: 'Alfil Inquisidor',
      faction: 'medieval',
      pieceType: 'b',
      moveStyle: 'ember_glide',
      primaryColor: '#f97316',
      secondaryColor: '#fef08a',
      durationMs: 600,
      renderMoveCanvas(ctx, p, from, to) {
        const cur = lerpPt(from, to, p);
        ctx.save();
        ctx.fillStyle = '#f97316';
        ctx.globalAlpha = 0.75 * (1 - p);
        ctx.beginPath();
        ctx.arc(cur.x, cur.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('medieval', 'b'),
    },

    r: {
      id: 'unit_medieval_r',
      name: 'Torre Baluarte',
      faction: 'medieval',
      pieceType: 'r',
      moveStyle: 'seismic_fortress',
      primaryColor: '#d97706',
      secondaryColor: '#fde047',
      durationMs: 650,
      renderMoveCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.strokeRect(to.x - 28 - p * 12, to.y - 28 - p * 12, 56 + p * 24, 56 + p * 24);
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('medieval', 'r'),
    },

    q: {
      id: 'unit_medieval_q',
      name: 'Dama Valquiria',
      faction: 'medieval',
      pieceType: 'q',
      moveStyle: 'valkyrie_spin',
      primaryColor: '#fbbf24',
      secondaryColor: '#f8fafc',
      durationMs: 600,
      renderMoveCanvas(ctx, p, from, to) {
        const cur = lerpPt(from, to, p);
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(cur.x - 24, cur.y);
        ctx.lineTo(cur.x + 24, cur.y);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(to.x - 50, to.y - 50);
        ctx.lineTo(to.x + 50, to.y + 50);
        ctx.moveTo(to.x + 50, to.y - 50);
        ctx.lineTo(to.x - 50, to.y + 50);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('medieval', 'q'),
    },

    k: {
      id: 'unit_medieval_k',
      name: 'Rey Monarca',
      faction: 'medieval',
      pieceType: 'k',
      moveStyle: 'crown_march',
      primaryColor: '#fbbf24',
      secondaryColor: '#fef08a',
      durationMs: 620,
      renderMoveCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 16 + p * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6 * (1 - p * 0.5);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 20 + p * 90, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('medieval', 'k'),
    },
  },

  // --------------------------------------------------------------------------
  // C. ENJAMBRE ALIENÍGENA (6 Coreografías Biomecánicas)
  // --------------------------------------------------------------------------
  alien: {
    p: {
      id: 'unit_alien_p',
      name: 'Peón Parásito',
      faction: 'alien',
      pieceType: 'p',
      moveStyle: 'acid_hop',
      primaryColor: '#34d399',
      secondaryColor: '#a855f7',
      durationMs: 560,
      renderMoveCanvas(ctx, p, _from, to, isCapture) {
        ctx.save();
        ctx.fillStyle = isCapture ? 'rgba(168, 85, 247, 0.45)' : 'rgba(52, 211, 153, 0.4)';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 12 + p * 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.fillStyle = '#a855f7';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 14 + Math.sin(p * Math.PI * 3) * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('alien', 'p'),
    },

    n: {
      id: 'unit_alien_n',
      name: 'Caballo Cambiaformas',
      faction: 'alien',
      pieceType: 'n',
      moveStyle: 'phase_submerge',
      primaryColor: '#a855f7',
      secondaryColor: '#34d399',
      durationMs: 650,
      renderMoveCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.5)';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.ellipse(from.x, from.y, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(52, 211, 153, 0.5)';
        ctx.beginPath();
        ctx.ellipse(to.x, to.y, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 22 + p * 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('alien', 'n'),
    },

    b: {
      id: 'unit_alien_b',
      name: 'Alfil Psíquico',
      faction: 'alien',
      pieceType: 'b',
      moveStyle: 'psychic_levitate',
      primaryColor: '#c084fc',
      secondaryColor: '#34d399',
      durationMs: 600,
      renderMoveCanvas(ctx, p, from, to) {
        const cur = lerpPt(from, to, p);
        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(cur.x, cur.y, 20 + Math.sin(p * 10) * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 14 + p * 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('alien', 'b'),
    },

    r: {
      id: 'unit_alien_r',
      name: 'Torre Leviatán',
      faction: 'alien',
      pieceType: 'r',
      moveStyle: 'slime_crawl',
      primaryColor: '#10b981',
      secondaryColor: '#a855f7',
      durationMs: 680,
      renderMoveCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 5;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo((from.x + to.x) / 2 + 25, (from.y + to.y) / 2 - 25, to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('alien', 'r'),
    },

    q: {
      id: 'unit_alien_q',
      name: 'Reina Colmena',
      faction: 'alien',
      pieceType: 'q',
      moveStyle: 'hive_orbit',
      primaryColor: '#34d399',
      secondaryColor: '#a855f7',
      durationMs: 600,
      renderMoveCanvas(ctx, p, from, to) {
        const cur = lerpPt(from, to, p);
        ctx.save();
        ctx.globalAlpha = 1 - p;
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2 + p * 8;
          ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#a855f7';
          ctx.beginPath();
          ctx.arc(cur.x + Math.cos(ang) * 24, cur.y + Math.sin(ang) * 24, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 16 + p * 68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('alien', 'q'),
    },

    k: {
      id: 'unit_alien_k',
      name: 'Rey Overmind',
      faction: 'alien',
      pieceType: 'k',
      moveStyle: 'dark_phase',
      primaryColor: '#a855f7',
      secondaryColor: '#34d399',
      durationMs: 600,
      renderMoveCanvas(ctx, p, _from, to) {
        ctx.save();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(to.x, to.y, 18 + p * 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      },
      renderAbilityCanvas(ctx, p, from, to) {
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      },
      playUnitAudio: createProceduralAudio('alien', 'k'),
    },
  },
};

export function getUnitMotion(faction: FactionId, pieceType: PieceType): UnitMotionSpec {
  const effective: PlayableFaction = faction === 'classic' ? 'future' : faction;
  return UNIT_ANIMATIONS[effective][pieceType];
}

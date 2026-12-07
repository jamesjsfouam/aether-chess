import gsap from 'gsap';
import confetti from 'canvas-confetti';
import * as Tone from 'tone';
import type * as THREE from 'three';
import type { FactionId } from '../engine/types';

// ============================================================================
// 1. GSAP ANIMATION HELPERS (3D Camera Cutscenes & UI Timelines)
// ============================================================================

export function animateCameraCutscene(
  camera: THREE.Camera,
  targetPos: { x: number; y: number; z: number },
  durationSec = 0.85,
  onComplete?: () => void
): gsap.core.Tween {
  return gsap.to(camera.position, {
    x: targetPos.x,
    y: targetPos.y,
    z: targetPos.z,
    duration: durationSec,
    ease: 'power3.out',
    onComplete,
  });
}

export function animateHudImpact(element: HTMLElement | null): void {
  if (!element) return;
  gsap.fromTo(
    element,
    { scale: 0.96, filter: 'brightness(1.35)' },
    { scale: 1, filter: 'brightness(1)', duration: 0.35, ease: 'back.out(1.7)' }
  );
}

// ============================================================================
// 2. CANVAS CONFETTI (GPU Particle Bursts for Checkmate & Relics)
// ============================================================================

const FACTION_CONFETTI_COLORS: Record<FactionId, string[]> = {
  future: ['#38bdf8', '#06b6d4', '#f8fafc', '#fbbf24'],
  medieval: ['#fbbf24', '#f97316', '#fef08a', '#e2e8f0'],
  alien: ['#34d399', '#10b981', '#c084fc', '#f8fafc'],
  classic: ['#a3d160', '#f8fafc', '#fbbf24', '#94a3b8'],
};

export function triggerVictoryConfetti(faction: FactionId = 'future'): void {
  if (typeof window === 'undefined') return;
  const colors = FACTION_CONFETTI_COLORS[faction] ?? FACTION_CONFETTI_COLORS.future;
  try {
    confetti({
      particleCount: 70,
      spread: 75,
      origin: { y: 0.58 },
      colors,
      disableForReducedMotion: true,
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.12, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.88, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });
    }, 220);
  } catch {
    // Ignore in non-DOM test environments
  }
}

export function triggerRelicBurst(): void {
  if (typeof window === 'undefined') return;
  try {
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.5 },
      colors: ['#22d3ee', '#fbbf24', '#f8fafc'],
      disableForReducedMotion: true,
    });
  } catch {
    // Ignore
  }
}

// ============================================================================
// 3. TONE.JS PROCEDURAL AUDIO SYNTHESIS (Dynamic Stingers & Chords)
// ============================================================================

let toneStarted = false;

async function ensureToneReady(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (!toneStarted && Tone.getContext().state !== 'running') {
      await Tone.start();
    }
    toneStarted = true;
    return true;
  } catch {
    return false;
  }
}

export async function playToneAbilityStinger(faction: FactionId): Promise<void> {
  if (!(await ensureToneReady())) return;
  try {
    const now = Tone.now();
    if (faction === 'future') {
      const synth = new Tone.FMSynth({
        harmonicity: 3.2,
        modulationIndex: 10,
        envelope: { attack: 0.01, decay: 0.25, sustain: 0.05, release: 0.2 },
      }).toDestination();
      synth.volume.value = -14;
      synth.triggerAttackRelease('C5', '16n', now);
      synth.triggerAttackRelease('G5', '16n', now + 0.07);
      window.setTimeout(() => synth.dispose(), 800);
    } else if (faction === 'medieval') {
      const poly = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.02, decay: 0.35, sustain: 0.15, release: 0.3 },
      }).toDestination();
      poly.volume.value = -16;
      poly.triggerAttackRelease(['D4', 'A4', 'D5'], '8n', now);
      window.setTimeout(() => poly.dispose(), 1000);
    } else {
      const synth = new Tone.AMSynth({
        envelope: { attack: 0.02, decay: 0.3, sustain: 0.1, release: 0.25 },
      }).toDestination();
      synth.volume.value = -14;
      synth.triggerAttackRelease('E4', '16n', now);
      synth.triggerAttackRelease('Bb4', '16n', now + 0.08);
      window.setTimeout(() => synth.dispose(), 900);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

export async function playToneBrilliantChord(): Promise<void> {
  if (!(await ensureToneReady())) return;
  try {
    const poly = new Tone.PolySynth(Tone.Synth).toDestination();
    poly.volume.value = -15;
    const now = Tone.now();
    poly.triggerAttackRelease(['E5', 'G#5', 'B5', 'E6'], '8n', now);
    window.setTimeout(() => poly.dispose(), 900);
  } catch {
    // Ignore
  }
}

// ============================================================================
// 4. EXTERNAL ASSET API CONNECTORS (Freesound, LottieFiles, Poly Pizza)
// ============================================================================

export interface ExternalAudioHit {
  id: number;
  name: string;
  previewHqMp3: string;
  duration: number;
  license: string;
}

/**
 * Search CC0 / Creative Commons sound effects from Freesound API v2.
 * Requires VITE_FREESOUND_API_KEY in .env when called from client.
 */
export async function searchFreesoundSfx(
  query: string,
  limit = 6
): Promise<ExternalAudioHit[]> {
  const apiKey = import.meta.env.VITE_FREESOUND_API_KEY as string | undefined;
  if (!apiKey) return [];
  const url = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(
    query
  )}&filter=license:%22Creative%20Commons%200%22&fields=id,name,previews,duration,license&page_size=${limit}&token=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: {
      id: number;
      name: string;
      previews?: { 'preview-hq-mp3'?: string };
      duration: number;
      license: string;
    }[];
  };
  return (data.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    previewHqMp3: r.previews?.['preview-hq-mp3'] ?? '',
    duration: r.duration,
    license: r.license,
  }));
}

export interface ExternalLottieHit {
  id: string;
  name: string;
  jsonUrl: string;
}

/**
 * Search public vector animations via LottieFiles GraphQL API.
 */
export async function searchLottieAnimations(
  query: string,
  limit = 6
): Promise<ExternalLottieHit[]> {
  const res = await fetch('https://graphql.lottiefiles.com/2022-08', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `query SearchPublic($q: String!, $first: Int!) {
        searchPublicAnimations(query: $q, first: $first) {
          edges { node { id name jsonUrl } }
        }
      }`,
      variables: { q: query, first: limit },
    }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    data?: {
      searchPublicAnimations?: {
        edges?: { node: { id: string; name: string; jsonUrl: string } }[];
      };
    };
  };
  return (data.data?.searchPublicAnimations?.edges ?? []).map((e) => e.node);
}

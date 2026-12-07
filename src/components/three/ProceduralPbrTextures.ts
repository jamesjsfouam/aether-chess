import * as THREE from 'three';
import type { FactionId } from '../../engine/types';

export interface FactionPbrMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const mapCache = new Map<string, FactionPbrMaps>();

function makeCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  srgb = false
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 16;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getFactionPbrMaps(faction: FactionId): FactionPbrMaps | null {
  if (typeof document === 'undefined') return null;
  const key = faction;
  const cached = mapCache.get(key);
  if (cached) return cached;

  let maps: FactionPbrMaps;

  if (key === 'classic') {
    // Subtle turned-wood / satin obsidian micro-grain without sci-fi carbon-fiber checkerboard
    const map = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2400; i++) {
        const y = Math.random() * s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
        ctx.fillRect(0, y, s, 1.5);
      }
    }, true);
    const roughnessMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#444444';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#4c4c4c' : '#3c3c3c';
        ctx.fillRect(0, Math.random() * s, s, 1.5);
      }
    });
    const bumpMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#888888' : '#787878';
        ctx.fillRect(0, Math.random() * s, s, 1.5);
      }
    });
    maps = { map, roughnessMap, bumpMap };
  } else if (key === 'future') {
    // Satin titanium + diagonal woven carbon-fiber micro-pattern
    const map = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(17, 24, 39, 0.08)';
      for (let y = 0; y < s; y += 16) {
        for (let x = 0; x < s; x += 16) {
          if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 8, 8);
        }
      }
    }, true);
    const roughnessMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#3d3d3d';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#6e6e6e';
      for (let y = 0; y < s; y += 16) {
        for (let x = 0; x < s; x += 16) {
          if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 8, 8);
        }
      }
    });
    const bumpMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#b4b4b4';
      for (let y = 0; y < s; y += 16) {
        for (let x = 0; x < s; x += 16) {
          if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 8, 8);
        }
      }
    });
    maps = { map, roughnessMap, bumpMap };
  } else if (key === 'medieval') {
    // Brushed dark forged steel grain & micro-wear
    const map = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#27303f';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 4200; i++) {
        const y = Math.random() * s;
        const x = Math.random() * s;
        const w = 18 + Math.random() * 64;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y, w, 1.5);
      }
    }, true);
    const roughnessMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#4c4c4c';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3200; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#686868' : '#333333';
        ctx.fillRect(Math.random() * s, Math.random() * s, 24 + Math.random() * 50, 2);
      }
    });
    const bumpMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2800; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
        ctx.fillRect(Math.random() * s, Math.random() * s, 20 + Math.random() * 45, 2);
      }
    });
    maps = { map, roughnessMap, bumpMap };
  } else {
    // Alien: Glossy obsidian organic cellular chitin
    const map = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#070a10';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 650; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const r = 6 + Math.random() * 18;
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }, true);
    const roughnessMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#242424';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 550; i++) {
        ctx.strokeStyle = '#484848';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.random() * s, Math.random() * s, 8 + Math.random() * 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    const bumpMap = makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = '#a8a8a8';
        ctx.beginPath();
        ctx.arc(Math.random() * s, Math.random() * s, 5 + Math.random() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    maps = { map, roughnessMap, bumpMap };
  }

  mapCache.set(key, maps);
  return maps;
}

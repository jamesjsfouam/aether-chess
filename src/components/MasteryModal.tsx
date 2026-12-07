import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Sparkles, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  loadCosmeticPrefs,
  loadUnlockedAchievements,
  saveCosmeticPrefs,
  type CosmeticPrefs,
} from '../engine/achievements';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const COMMANDER_TITLES = [
  'Comandante Táctico',
  'Arquitecto Orbital',
  'Mariscal de Hierro',
  'Mente Colmena',
  'Gran Maestro del Éter',
];

export const MasteryModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [cosmetics, setCosmetics] = useState<CosmeticPrefs>(() => loadCosmeticPrefs());

  if (!isOpen) return null;

  const unlocked = new Set(loadUnlockedAchievements());

  const updateCosmetic = <K extends keyof CosmeticPrefs>(key: K, val: CosmeticPrefs[K]) => {
    const next = { ...cosmetics, [key]: val };
    setCosmetics(next);
    saveCosmeticPrefs(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div role="dialog" aria-modal="true" aria-label="Hazañas" className="liquid-glass flex max-h-[85dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-emerald-300" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Maestría por Facción · 36 Hazañas y Cosméticos
              </h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                Desbloqueadas: {unlocked.size} / {ACHIEVEMENTS.length} · Título: {cosmetics.commanderTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
              aria-label="Cerrar hazañas"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 overflow-y-auto">
          {/* Unlockable Cosmetics Selector */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-300">
              <Sparkles className="h-4 w-4" /> Personalización de Maestría
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">Estela de Movimiento</div>
                <div className="grid grid-cols-2 gap-1">
                  {(['faction', 'plasma', 'solar', 'void'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => updateCosmetic('trailStyle', t)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold capitalize cursor-pointer ${
                        cosmetics.trailStyle === t
                          ? 'border-sky-400/60 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-black/30 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">Acabado Tablero 3D</div>
                <div className="grid grid-cols-2 gap-1">
                  {(['gloss', 'matte', 'obsidian', 'crystal'] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => updateCosmetic('boardFinish', b)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold capitalize cursor-pointer ${
                        cosmetics.boardFinish === b
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-white'
                          : 'border-white/10 bg-black/30 text-slate-400'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">Título Táctico</div>
                <select
                  value={cosmetics.commanderTitle}
                  onChange={(e) => updateCosmetic('commanderTitle', e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  {COMMANDER_TITLES.map((title) => (
                    <option key={title} value={title} className="bg-[#090d16]">
                      {title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 36 Achievements Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const isUnlocked = unlocked.has(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                    isUnlocked
                      ? 'border-emerald-400/50 bg-emerald-500/12'
                      : 'border-white/10 bg-white/5 opacity-75'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isUnlocked
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/10 bg-black/30 text-slate-500'
                    }`}
                  >
                    {isUnlocked ? (
                      <Award className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white truncate">
                        {ach.title}
                      </span>
                      {isUnlocked && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      )}
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      {ach.category}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {ach.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

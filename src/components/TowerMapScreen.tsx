import { TOWER_FLOOR_COUNT } from '../engine/campaign';
import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Cpu, Crown } from 'lucide-react';
import type { PieceType } from '../engine/types';
import { ABILITIES, FACTIONS, getAbilityForPiece } from '../engine/factions';
import { RELICS, TOWER_FLOORS, type CampaignRunState } from '../engine/campaign';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';
import {
  AlienEmblemIcon,
  FutureEmblemIcon,
  MedievalEmblemIcon,
  RelicIcon,
  TowerSpireIcon,
} from './icons/CustomIcons';

interface TowerMapScreenProps {
  run: CampaignRunState;
  onSelectNodeKind?: (kind: 'standard' | 'elite' | 'sanctuary') => void;
  onStartFloor: () => void;
  onAbandonRun: () => void;
  onBackToLobby: () => void;
}

const SLOT_ORDER: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];

const FloorFactionEmblem: React.FC<{ faction: string; className?: string }> = ({
  faction,
  className,
}) => {
  if (faction === 'future') return <FutureEmblemIcon className={className} />;
  if (faction === 'medieval') return <MedievalEmblemIcon className={className} />;
  if (faction === 'alien') return <AlienEmblemIcon className={className} />;
  return <Cpu className={className} />;
};

export const TowerMapScreen: React.FC<TowerMapScreenProps> = ({
  run,
  onSelectNodeKind,
  onStartFloor,
  onAbandonRun,
  onBackToLobby,
}) => {
  const activeNode = run.selectedNodeKind ?? 'standard';
  const currentFloorDef =
    TOWER_FLOORS.find((f) => f.floor === run.currentFloor) ?? TOWER_FLOORS[0];


  return (
    <div className="fixed inset-0 flex w-full flex-col items-center overflow-y-auto px-4 py-6 sm:px-8">
      <div className="w-full max-w-5xl space-y-5">
        {/* Header */}
        <div className="hud-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <TowerSpireIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300/85">
                CAMPAÑA ROGUELIKE
              </p>
              <h1 className="font-display text-2xl font-black tracking-tight text-white">
                ASCENSO DE LA TORRE
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLobby}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Lobby
            </button>
            <button
              type="button"
              onClick={onAbandonRun}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-300 transition hover:bg-rose-500/20 cursor-pointer"
            >
              Abandonar Incursión
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Tower progression */}
          <div className="hud-panel relative order-2 rounded-2xl border border-white/10 p-5 lg:order-none lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                MAPA DE PROGRESO (PISOS 1 - {TOWER_FLOOR_COUNT})
              </span>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                PISO ACTUAL: {run.currentFloor} / {TOWER_FLOOR_COUNT}
              </span>
            </div>

            <div className="relative space-y-3">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-6 left-6 top-6 w-0.5 bg-gradient-to-b from-amber-400/70 via-cyan-400/50 to-emerald-400/40"
              />

              {TOWER_FLOORS.map((floorDef) => {
                const isCleared = run.clearedFloors.includes(floorDef.floor);
                const isCurrent = run.currentFloor === floorDef.floor;
                const isLocked = floorDef.floor > run.currentFloor;

                return (
                  <motion.div
                    key={floorDef.floor}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: (TOWER_FLOOR_COUNT - floorDef.floor) * 0.04 }}
                    className={`relative flex items-center gap-4 rounded-xl border p-3.5 transition ${
                      isCurrent
                        ? 'border-amber-400/60 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-slate-900/90 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                        : isCleared
                        ? 'border-emerald-400/35 bg-emerald-950/20'
                        : 'border-white/5 bg-slate-950/50 opacity-60'
                    }`}
                  >
                    <div
                      className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                        isCurrent
                          ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                          : isCleared
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/15 bg-slate-900 text-slate-500'
                      }`}
                    >
                      {isCleared ? (
                        <Check className="h-5 w-5" />
                      ) : floorDef.isBossOverpowered ? (
                        <Crown className="h-5 w-5" />
                      ) : (
                        <FloorFactionEmblem faction={floorDef.faction} className="h-6 w-6" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
                          PISO {floorDef.floor}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">
                          {floorDef.bossName}
                        </span>
                        {isCurrent && (
                          <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-300">
                            EN CURSO
                          </span>
                        )}
                        {isCleared && (
                          <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                            SUPERADO
                          </span>
                        )}
                        {isLocked && (
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                            BLOQUEADO
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-sm font-bold text-white sm:text-base">
                        {floorDef.title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-300/85">
                        {floorDef.ruleSummary}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Right: Active Formation, Relics & Enter Floor CTA */}
          <div className="order-1 flex flex-col gap-4 lg:order-none lg:col-span-5">
            <div className="hud-panel rounded-2xl border border-amber-400/25 p-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/90">
                  PRÓXIMO ENCUENTRO
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {currentFloorDef.faction === 'classic'
                    ? 'Ajedrez Clásico'
                    : FACTIONS[currentFloorDef.faction].name}
                </span>
              </div>
              <h2 className="mt-1 font-display text-xl font-black text-white">
                {currentFloorDef.title}
              </h2>
              <p className="mt-1 text-xs text-slate-300">{currentFloorDef.bossName}</p>
              <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-200">
                <span className="font-bold text-amber-300">Regla de Piso: </span>
                {currentFloorDef.ruleSummary}
              </div>

              {/* Branching Tactical Route Nodes (M751-M770) */}
              {run.currentFloor < TOWER_FLOOR_COUNT && onSelectNodeKind && (
                <div className="mt-3 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Ruta Táctica del Piso
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'standard' as const, label: 'Estándar', desc: 'Reglas base' },
                      { id: 'elite' as const, label: 'Asalto Élite', desc: 'IA +1 · recompensa +1E' },
                      { id: 'sanctuary' as const, label: 'Santuario', desc: 'Escudo de peones' },
                    ].map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => onSelectNodeKind(node.id)}
                        className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                          activeNode === node.id
                            ? 'border-amber-400/70 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{node.label}</div>
                        <div className="text-[9px] text-slate-400">{node.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onStartFloor}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-5 py-3.5 text-sm font-black uppercase tracking-[0.14em] text-slate-950 shadow-[0_0_25px_rgba(245,158,11,0.35)] transition hover:brightness-110 cursor-pointer"
              >
                <span>Entrar al Piso {run.currentFloor}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="hud-panel rounded-2xl border border-white/10 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  TU FORMACIÓN ({run.maxBudget} ENERGÍA MAX)
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  {run.stats.brilliantMoves} BRILLANTES | {run.stats.totalKills} BAJAS
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {SLOT_ORDER.map((pt) => {
                  const faction = run.deck.slots[pt];
                  const isOp = Boolean(run.overpoweredSlots[pt]);
                  const abilityId = getAbilityForPiece(
                    faction,
                    pt,
                    isOp ? 'overpowered' : 'tactical'
                  );
                  const ability = abilityId ? ABILITIES[abilityId] : null;
                  const factionName = FACTIONS[faction].name;
                  return (
                    <div
                      key={pt}
                      title={`${factionName} — ${ability?.name ?? 'Unidad'}: ${ability?.description ?? ''}`}
                      className={`flex flex-col items-center rounded-xl border p-2 text-center ${
                        isOp
                          ? 'border-rose-400/50 bg-rose-500/10'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="h-9 w-9">
                        <FactionPieceSVG type={pt} faction={faction} />
                      </div>
                      <span className="mt-1 text-[10px] font-bold text-white">
                        {ability?.name ?? 'Unidad'}
                      </span>
                      {isOp && (
                        <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-rose-300">
                          OVERPOWERED
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hud-panel rounded-2xl border border-white/10 p-4">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                RELIQUIAS ACTIVAS ({run.relics.length})
              </span>
              {run.relics.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  Supera el Piso 1 para elegir tu primera Reliquia táctica.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {run.relics.map((rid) => {
                    const relic = RELICS[rid];
                    return (
                      <div
                        key={rid}
                        className="flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-2.5"
                      >
                        <div className="mt-0.5 shrink-0 text-cyan-300">
                          <RelicIcon relicId={rid} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">{relic.name}</p>
                          <p className="text-[11px] leading-snug text-slate-300">
                            {relic.effectText}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

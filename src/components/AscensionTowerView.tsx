import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ArrowLeft,
  Crown,
  Flame,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import * as THREE from 'three';
import {
  V6_TOWER_FLOORS,
  type V6FactionId,
  type V6TowerFloorBalance,
} from '../config/balanceConfig';
import {
  applyPerkSelection,
  formatPerkDescription,
  getActivePerkEntries,
  getTotalAlivePieces,
  rollPerkChoices,
  type RolledPerkChoice,
  type TowerRunState,
} from '../game/perksEngine';
import type { PerkScope } from '../data/perksCatalog';

interface AscensionTowerViewProps {
  run: TowerRunState;
  initialShowPerkDraft?: boolean;
  onSelectPerk?: (nextRun: TowerRunState, perkId: string) => void;
  onStartFloor: (floor: V6TowerFloorBalance) => void;
  onAbandonRun: () => void;
  onBackToLobby: () => void;
}

const FACTION_LABELS: Record<V6FactionId, string> = {
  horizonte: '01 · HORIZONTE',
  valdris: '02 · VALDRIS',
  xylar: '03 · XYLAR',
};

const FACTION_ACCENTS: Record<V6FactionId, string> = {
  horizonte: '#2B7FFF',
  valdris: '#C8963E',
  xylar: '#1F8A70',
};

function ScopeIcon({ scope }: { scope: PerkScope }) {
  const cls = 'h-4 w-4 text-[#C8963E]';
  switch (scope) {
    case 'pawn':
      return <Shield className={cls} strokeWidth={1.75} />;
    case 'knight':
      return <Zap className={cls} strokeWidth={1.75} />;
    case 'bishop':
      return <Target className={cls} strokeWidth={1.75} />;
    case 'rook':
      return <Flame className={cls} strokeWidth={1.75} />;
    case 'queen':
      return <Swords className={cls} strokeWidth={1.75} />;
    case 'king':
      return <Crown className={cls} strokeWidth={1.75} />;
    default:
      return <Sparkles className={cls} strokeWidth={1.75} />;
  }
}

function TowerMonolithScene({
  currentFloor,
  clearedFloors,
  accentHex,
}: {
  currentFloor: number;
  clearedFloors: number[];
  accentHex: string;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.18) * 0.14;
    }
  });

  return (
    <>
      <color attach="background" args={['#0B0D10']} />
      <fog attach="fog" args={['#0B0D10', 9, 22]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 10, 6]} intensity={1.35} color="#F4F1EA" />
      <pointLight position={[-4, 4, 4]} intensity={1.2} color={accentHex} />
      <pointLight position={[3, -1, 3]} intensity={0.8} color="#C8963E" />

      <group ref={groupRef} position={[0, -2.5, 0]}>
        {/* Central luminous spine */}
        <mesh position={[0, 2.8, 0]}>
          <boxGeometry args={[0.14, 6.2, 0.14]} />
          <meshStandardMaterial
            color="#C8963E"
            emissive="#C8963E"
            emissiveIntensity={0.65}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* 8 Stepped architectural strata */}
        {V6_TOWER_FLOORS.map((f, idx) => {
          const y = idx * 0.72;
          const radius = 2.6 - idx * 0.18;
          const isCurrent = f.floor === currentFloor;
          const isCleared = clearedFloors.includes(f.floor);
          const edgeColor = isCurrent
            ? '#C8963E'
            : isCleared
            ? '#1F8A70'
            : '#2A2F3A';

          return (
            <group key={f.floor} position={[0, y, 0]}>
              <mesh>
                <cylinderGeometry args={[radius, radius + 0.08, 0.42, 6]} />
                <meshStandardMaterial
                  color={isCurrent ? '#1A1D23' : '#121417'}
                  metalness={0.72}
                  roughness={0.34}
                />
              </mesh>
              <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[radius - 0.06, radius, 6]} />
                <meshBasicMaterial color={edgeColor} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}

export const AscensionTowerView: React.FC<AscensionTowerViewProps> = ({
  run,
  initialShowPerkDraft = false,
  onSelectPerk,
  onStartFloor,
  onAbandonRun,
  onBackToLobby,
}) => {
  const [selectedFloorNum, setSelectedFloorNum] = useState<number>(run.currentFloor);
  const [showPerkDraft, setShowPerkDraft] = useState<boolean>(initialShowPerkDraft);
  const [rerollTick, setRerollTick] = useState<number>(0);

  const activeFloorDef =
    V6_TOWER_FLOORS.find((f) => f.floor === selectedFloorNum) ??
    V6_TOWER_FLOORS[0];

  const totalAlive = getTotalAlivePieces(run.survivingRoster);
  const activePerks = useMemo(
    () => getActivePerkEntries(run.activePerks, run.survivingRoster),
    [run.activePerks, run.survivingRoster]
  );

  const rolledChoices: RolledPerkChoice[] = useMemo(() => {
    void rerollTick;
    return rollPerkChoices(run);
  }, [run, rerollTick]);

  const hasForge = (run.activePerks.forja_de_reliquias ?? 0) > 0;
  const canReroll = hasForge && run.rerollsRemaining > 0;

  const handlePickPerk = (choice: RolledPerkChoice) => {
    const nextRun = applyPerkSelection(run, choice.perk.id);
    setShowPerkDraft(false);
    onSelectPerk?.(nextRun, choice.perk.id);
  };

  const handleReroll = () => {
    if (!canReroll) return;
    setRerollTick((t) => t + 1);
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0B0D10] text-[#F4F1EA]">
      {/* Top Bar (52px, #121417, 1px #2A2F3A) */}
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#2A2F3A] bg-[#121417] px-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex items-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1.5 text-xs font-medium tracking-wide text-[#F4F1EA] transition hover:border-[#C8963E] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Salir de la Torre
          </button>
          <div className="h-4 w-px bg-[#2A2F3A]" />
          <h1 className="font-display text-sm font-semibold tracking-tight text-[#F4F1EA]">
            Torre de Ascensión <span className="text-[#94A3B8]">/</span>{' '}
            <span className="text-[#C8963E]">{activeFloorDef.stratumTitle}</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1 font-mono text-[11px] tracking-wider text-[#F4F1EA] tabular-nums md:flex">
            <span className="text-[#94A3B8]">EJÉRCITO VIVO:</span>
            <span className="font-semibold text-[#C8963E]">
              {totalAlive}/16 PIEZAS
            </span>
            <span className="text-[#2A2F3A]">·</span>
            <span className="text-[#94A3B8]">FACCIÓN:</span>
            <span>{FACTION_LABELS[run.faction]}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowPerkDraft((v) => !v)}
            className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#C8963E] transition hover:border-[#C8963E] cursor-pointer"
          >
            {showPerkDraft ? 'Ver Monolito' : 'Selector Perks'}
          </button>

          <button
            type="button"
            onClick={onAbandonRun}
            className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2.5 py-1 text-[11px] font-medium text-[#94A3B8] transition hover:border-rose-500/60 hover:text-rose-300 cursor-pointer"
          >
            Reiniciar
          </button>

          <div className="flex items-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1 font-mono text-[11px] tabular-nums">
            <span className="font-bold text-[#C8963E]">AC</span>
            <span className="text-[#F4F1EA]">ALBA_ROOK</span>
            <span className="text-[#94A3B8]">/ 1816</span>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="relative flex min-h-0 flex-1">
        {/* Left Editorial Column (340px, #121417, border-r #2A2F3A) */}
        <aside className="flex w-[340px] shrink-0 flex-col justify-between border-r border-[#2A2F3A] bg-[#121417]">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8963E] tabular-nums">
              ASCENSIÓN ROGUELIKE · SEMILLA #{run.seed}
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold leading-tight tracking-tight text-[#F4F1EA]">
              {activeFloorDef.stratumTitle}
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
              {activeFloorDef.modifierSummary}
            </p>

            {/* Boss / Tier Meta Strip */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-y border-[#2A2F3A] py-3 font-mono text-[11px] tabular-nums">
              <div>
                <div className="text-[10px] uppercase text-[#94A3B8]">COMANDANTE</div>
                <div className="mt-0.5 font-semibold text-[#F4F1EA]">
                  {activeFloorDef.bossName}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#94A3B8]">NIVEL IA</div>
                <div className="mt-0.5 font-semibold text-[#C8963E]">
                  {activeFloorDef.elo} ELO · {activeFloorDef.enemyPerkCount} PERKS
                </div>
              </div>
            </div>

            {/* Active Army Perks Panel */}
            <div className="mt-4 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">
                PERKS ACTIVOS DEL EJÉRCITO
              </span>
              <span className="font-mono text-[10px] text-[#C8963E] tabular-nums">
                {activePerks.length} EQUIPADOS
              </span>
            </div>

            <div className="mt-2 divide-y divide-[#2A2F3A] border-t border-[#2A2F3A]">
              {activePerks.length === 0 ? (
                <div className="py-4 text-xs text-[#94A3B8]">
                  Sin perks activos todavía. Supera el Estrato 01 para obtener tu primera reliquia táctica.
                </div>
              ) : (
                activePerks.map(({ perk, scopeSummary, badgeText }) => (
                  <div
                    key={perk.id}
                    className="flex items-start justify-between gap-3 py-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23]">
                        <ScopeIcon scope={perk.scope} />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#F4F1EA]">
                          {perk.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[#94A3B8]">
                          {scopeSummary}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-[2px] border border-[#C8963E]/60 bg-[#1A1D23] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#C8963E] tabular-nums">
                      {badgeText}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Primary Bottom CTA */}
          <div className="border-t border-[#2A2F3A] bg-[#121417] p-5">
            <button
              type="button"
              onClick={() => onStartFloor(activeFloorDef)}
              className="w-full rounded-[2px] bg-[#C8963E] px-4 py-3 text-sm font-bold tracking-wide text-[#121417] transition hover:brightness-110 cursor-pointer"
            >
              Iniciar combate del Piso
            </button>
          </div>
        </aside>

        {/* Right 3D Monolith & Floor Plates (calc(100vw - 340px)) */}
        <main className="relative flex-1 overflow-hidden bg-[#0B0D10]">
          <div className="absolute inset-0">
            <Canvas camera={{ position: [0, 2.2, 7.8], fov: 40 }}>
              <TowerMonolithScene
                currentFloor={activeFloorDef.floor}
                clearedFloors={run.clearedFloors}
                accentHex={FACTION_ACCENTS[run.faction]}
              />
            </Canvas>
          </div>

          {/* Floating Floor Selector Nodes over 3D Monolith */}
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-6">
            <div className="flex justify-end">
              <div className="pointer-events-auto grid grid-cols-2 gap-2 sm:grid-cols-4">
                {V6_TOWER_FLOORS.map((f) => {
                  const isCurrent = f.floor === activeFloorDef.floor;
                  const isCleared = run.clearedFloors.includes(f.floor);
                  const isLocked = f.floor > run.currentFloor;
                  return (
                    <button
                      key={f.floor}
                      type="button"
                      onClick={() => setSelectedFloorNum(f.floor)}
                      className={`rounded-[2px] border px-3 py-2 text-left transition cursor-pointer ${
                        isCurrent
                          ? 'border-[#C8963E] bg-[#121417]/95'
                          : isCleared
                          ? 'border-[#1F8A70]/70 bg-[#121417]/90'
                          : isLocked
                          ? 'border-[#2A2F3A] bg-[#121417]/75 opacity-60'
                          : 'border-[#2A2F3A] bg-[#121417]/90 hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                        <span className={isCurrent ? 'text-[#C8963E]' : 'text-[#94A3B8]'}>
                          PISO 0{f.floor}
                        </span>
                        <span className="text-[#94A3B8]">{f.elo}</span>
                      </div>
                      <div className="mt-0.5 truncate text-xs font-semibold text-[#F4F1EA]">
                        {f.bossName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom-right Reward Summary Card */}
            <div className="flex justify-end">
              <div className="pointer-events-auto w-full max-w-sm rounded-[2px] border border-[#2A2F3A] bg-[#121417]/95 p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8963E]">
                  RECOMPENSA DEL ESTRATO 0{activeFloorDef.floor}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#F4F1EA]">
                  {activeFloorDef.rewardSummary}
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#94A3B8] tabular-nums">
                  FACCIÓN RIVAL: {FACTION_LABELS[activeFloorDef.faction]} · NIVEL {activeFloorDef.aiTier}
                </div>
              </div>
            </div>
          </div>

          {/* Post-Floor Perk Selector Overlay (3 or 4 Horizontal Cards) */}
          {showPerkDraft && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0D10]/88 p-6 backdrop-blur-sm">
              <div className="w-full max-w-5xl rounded-[2px] border border-[#2A2F3A] bg-[#121417] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A2F3A] pb-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8963E]">
                      SELECCIÓN TÁCTICA POST-COMBATE · ESTRATO 0{run.currentFloor}
                    </div>
                    <h3 className="mt-1 font-display text-xl font-bold text-[#F4F1EA]">
                      Elige 1 Perk sincronizado con tu ejército vivo ({totalAlive}/16 piezas)
                    </h3>
                  </div>

                  {hasForge && (
                    <button
                      type="button"
                      disabled={!canReroll}
                      onClick={handleReroll}
                      className="flex items-center gap-2 rounded-[2px] border border-[#C8963E] bg-[#1A1D23] px-3 py-1.5 font-mono text-xs font-semibold text-[#C8963E] disabled:opacity-40 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Volver a tirar ({run.rerollsRemaining} disponible)
                    </button>
                  )}
                </div>

                <div
                  className={`mt-5 grid grid-cols-1 gap-4 ${
                    rolledChoices.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'
                  }`}
                >
                  {rolledChoices.map((choice) => {
                    const isUnique = choice.perk.stacking === 'unique';
                    return (
                      <button
                        key={choice.perk.id}
                        type="button"
                        onClick={() => handlePickPerk(choice)}
                        className="flex flex-col justify-between rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-4 text-left transition hover:border-[#C8963E] cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                                isUnique
                                  ? 'border-[#94A3B8] text-[#F4F1EA]'
                                  : 'border-[#C8963E] text-[#C8963E]'
                              }`}
                            >
                              {choice.stackingBadge}
                            </span>
                            <ScopeIcon scope={choice.perk.scope} />
                          </div>

                          <h4 className="mt-3 font-display text-base font-bold text-[#F4F1EA]">
                            {choice.perk.name}
                          </h4>

                          <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                            {formatPerkDescription(choice.perk, choice.nextStacks)}
                          </p>
                        </div>

                        <div className="mt-4 border-t border-[#2A2F3A] pt-3 font-mono text-[10px] uppercase tracking-wider text-[#C8963E] tabular-nums">
                          {choice.compatibilityLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

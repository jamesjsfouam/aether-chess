import { SceneryBackdrop, SceneryWebGLBoundary } from './SceneryBackdrop';
import { STUDIO_ENVIRONMENT, STUDIO_STONE } from '../config/assets';
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import {
  ArrowLeft,
  Crown,
  Flame,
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
  getActivePerkEntries,
  getTotalAlivePieces,
  rollPerkChoices,
  type RolledPerkChoice,
  type TowerRunState,
} from '../game/perksEngine';
import type { PerkScope } from '../data/perksCatalog';
import { PerkDraftModal } from './PerkDraftModal';
import { getTowerStageFloor } from '../game/towerProgression.js';

interface AscensionTowerViewProps {
  run: TowerRunState;
  initialShowPerkDraft?: boolean;
  onSelectPerk?: (nextRun: TowerRunState, perkId: string) => void;
  onRerollPerks?: (nextRun: TowerRunState) => void;
  onStartFloor: (floor: V6TowerFloorBalance) => void;
  onRestartRun: () => void;
  onAbandonRun: () => void;
  onBackToLobby: () => void;
}

interface ProjectedNode {
  floor: number;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  side: 'left' | 'right';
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

function ScopeIcon18({ scope }: { scope: PerkScope }) {
  const cls = 'h-[18px] w-[18px] text-[#F4F1EA]';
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

function BasaltTexturedMaterial({ isCurrent }: { isCurrent: boolean }) {
  const diffMap = useLoader(
    THREE.TextureLoader,
    STUDIO_STONE
  );
  diffMap.wrapS = THREE.RepeatWrapping;
  diffMap.wrapT = THREE.RepeatWrapping;
  diffMap.repeat.set(2, 1);

  return (
    <meshStandardMaterial
      map={diffMap}
      color={isCurrent ? '#2A2E38' : '#181B21'}
      metalness={0.62}
      roughness={0.48}
    />
  );
}

function TowerMonolithScene({
  currentFloor,
  clearedFloors,
  accentHex,
  onProjectedUpdate,
}: {
  currentFloor: number;
  clearedFloors: number[];
  accentHex: string;
  onProjectedUpdate: (nodes: ProjectedNode[]) => void;
}) {
  const { camera, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const lastEmitRef = useRef<number>(0);

  // Focus camera slightly toward active stratum in ascending isometric perspective
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const targetY = -1.6 + (currentFloor - 1) * 0.56;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, -0.45 + Math.sin(t * 0.25) * 0.12, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY + 1.15, 0.04);
    camera.position.z = 9.2;
    camera.lookAt(0, targetY + 0.35, 0);

    if (t - lastEmitRef.current > 0.06 && groupRef.current) {
      lastEmitRef.current = t;
      const projected: ProjectedNode[] = V6_TOWER_FLOORS.map((f, idx) => {
        const y = idx * 0.72;
        const radius = 2.45 - idx * 0.18;
        const side: 'left' | 'right' = idx % 2 === 0 ? 'right' : 'left';
        const edgeX = side === 'right' ? radius * 0.85 : -radius * 0.85;
        const worldAnchor = new THREE.Vector3(edgeX, y - 2.4, 0.2);
        const ndc = worldAnchor.clone().project(camera);
        const anchorX = (ndc.x * 0.5 + 0.5) * size.width;
        const anchorY = (-ndc.y * 0.5 + 0.5) * size.height;

        const labelOffsetX = side === 'right' ? 112 : -290;
        return {
          floor: f.floor,
          anchorX,
          anchorY,
          x: Math.max(24, Math.min(size.width - 280, anchorX + labelOffsetX)),
          y: Math.max(76, Math.min(size.height - 96, anchorY - 18)),
          side,
        };
      });
      // Enforce non-overlapping vertical separation (>= 58px) per side
      for (const sideKey of ['left', 'right'] as const) {
        const sideNodes = projected
          .filter((n) => n.side === sideKey)
          .sort((a, b) => a.y - b.y);
        for (let i = 1; i < sideNodes.length; i++) {
          if (sideNodes[i].y - sideNodes[i - 1].y < 58) {
            sideNodes[i].y = sideNodes[i - 1].y + 58;
          }
        }
      }
      onProjectedUpdate(projected);
    }
  });

  return (
    <>
      <fog attach="fog" args={['#0E1014', 10, 24]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 12, 7]} intensity={1.45} color="#F4F1EA" />
      <pointLight position={[-4, 4, 5]} intensity={1.3} color={accentHex} />
      <pointLight position={[3, 1, 4]} intensity={1.1} color="#C8963E" />

      <Suspense fallback={null}>
        <Environment files={STUDIO_ENVIRONMENT} />
      </Suspense>

      <group ref={groupRef} position={[0, -2.4, 0]}>
        {/* Central Old Gold luminous spine */}
        <mesh position={[0, 2.85, 0]}>
          <boxGeometry args={[0.1, 6.4, 0.1]} />
          <meshStandardMaterial
            color="#C8963E"
            emissive="#C8963E"
            emissiveIntensity={0.85}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Summit Spire */}
        <mesh position={[0, 6.25, 0]}>
          <coneGeometry args={[0.28, 0.95, 6]} />
          <meshStandardMaterial
            color="#C8963E"
            emissive="#C8963E"
            emissiveIntensity={0.5}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* 8 Stepped Basalt Strata */}
        {V6_TOWER_FLOORS.map((f, idx) => {
          const y = idx * 0.72;
          const radius = 2.45 - idx * 0.18;
          const isCurrent = f.floor === currentFloor;
          const isCleared = clearedFloors.includes(f.floor);
          const rimColor = isCurrent
            ? '#C8963E'
            : isCleared
            ? '#1F8A70'
            : '#2A2F3A';

          return (
            <group key={f.floor} position={[0, y, 0]}>
              <mesh>
                <cylinderGeometry args={[radius, radius + 0.08, 0.44, 6]} />
                <Suspense
                  fallback={
                    <meshStandardMaterial
                      color={isCurrent ? '#242832' : '#14171D'}
                      metalness={0.7}
                      roughness={0.38}
                    />
                  }
                >
                  <BasaltTexturedMaterial isCurrent={isCurrent} />
                </Suspense>
              </mesh>

              {/* Top bevel ring */}
              <mesh position={[0, 0.225, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[radius - 0.05, radius, 6]} />
                <meshBasicMaterial color={rimColor} side={THREE.DoubleSide} />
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
  onRerollPerks,
  onStartFloor,
  onRestartRun,
  onBackToLobby,
}) => {
  const [selectedFloorNum, setSelectedFloorNum] = useState<number>(getTowerStageFloor(run.currentFloor));
  const [showPerkDraft, setShowPerkDraft] = useState<boolean>(initialShowPerkDraft);
  useEffect(() => setSelectedFloorNum(getTowerStageFloor(run.currentFloor)), [run.currentFloor]);
  useEffect(() => setShowPerkDraft(initialShowPerkDraft), [initialShowPerkDraft]);
  const [projectedNodes, setProjectedNodes] = useState<ProjectedNode[]>([]);

  const handleProjectedUpdate = useCallback((nodes: ProjectedNode[]) => {
    setProjectedNodes(nodes);
  }, []);

  const activeFloorDef =
    V6_TOWER_FLOORS.find((f) => f.floor === selectedFloorNum) ??
    V6_TOWER_FLOORS[0];
  const currentStageFloor = getTowerStageFloor(run.currentFloor);
  const canStartSelectedFloor = selectedFloorNum === currentStageFloor;

  const floorCode = String(activeFloorDef.floor).padStart(2, '0');
  const totalAlive = getTotalAlivePieces(run.survivingRoster);
  const activePerks = useMemo(
    () => getActivePerkEntries(run.activePerks, run.survivingRoster),
    [run.activePerks, run.survivingRoster]
  );

  const rolledChoices: RolledPerkChoice[] = useMemo(() => {
    let seed = 2166136261;
    for (const char of `${run.seed}/${run.currentFloor}/${run.draftReroll ?? 0}`) {
      seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
    }
    return rollPerkChoices(run, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    });
  }, [run]);

  const handlePickPerk = (choice: RolledPerkChoice) => {
    const nextRun = applyPerkSelection(run, choice.perk.id);
    setShowPerkDraft(false);
    onSelectPerk?.(nextRun, choice.perk.id);
  };

  const handleReroll = () => {
    if ((run.activePerks.forja_de_reliquias ?? 0) <= 0 || run.rerollsRemaining <= 0) {
      return;
    }
    onRerollPerks?.({ ...run, rerollsRemaining: run.rerollsRemaining - 1, draftReroll: (run.draftReroll ?? 0) + 1 });
  };

  const streakCount = run.clearedFloors.length;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#121417] text-[#F4F1EA]">
      {/* A. Barra Superior (52px, #121417, border-b 1px #2A2F3A) */}
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#2A2F3A] bg-[#121417] px-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex items-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] transition hover:border-[#C8963E] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Salir de la Torre
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Reiniciar la torre desde el piso 1? Se perderá el progreso de esta incursión.')) onRestartRun();
            }}
            className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1.5 text-xs font-medium text-[#94A3B8] transition hover:border-[#C8963E] hover:text-[#F4F1EA] cursor-pointer"
          >
            Reiniciar torre
          </button>
          <div className="h-5 w-px bg-[#2A2F3A]" />
          <h1 className="font-display text-sm font-semibold tracking-tight text-[#F4F1EA]">
            Torre de Ascensión <span className="text-[#94A3B8]">/</span>{' '}
            <span>{activeFloorDef.stratumTitle}</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden font-mono text-[11px] tracking-wider text-[#94A3B8] tabular-nums md:block">
            EJÉRCITO VIVO: <span className="text-[#F4F1EA]">{totalAlive}/16 PIEZAS</span> · FACCIÓN:{' '}
            <span className="text-[#F4F1EA]">{FACTION_LABELS[run.faction]}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowPerkDraft((v) => !v)}
            className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#94A3B8] transition hover:border-[#C8963E] hover:text-[#C8963E] cursor-pointer"
          >
            {showPerkDraft ? 'Cerrar Perks' : 'Vista Perks'}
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
        {/* B. Columna Izquierda Editorial (width: 340px, #121417, border-r 1px #2A2F3A) */}
        <aside className="flex w-[340px] shrink-0 flex-col justify-between border-r border-[#2A2F3A] bg-[#121417]">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-5">
            {/* 1. Cabecera de Piso */}
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8] tabular-nums">
              ASCENSIÓN ROGUELIKE · SEMILLA #{run.seed}
            </div>

            <h2 className="mt-2 font-display text-[32px] font-bold leading-[1.15] tracking-tight text-[#F4F1EA]">
              {run.runMode === 'infinite' && canStartSelectedFloor
                ? `Piso ${run.currentFloor}`
                : `Estrato ${floorCode}`} · {activeFloorDef.bossName}
            </h2>

            <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-[#94A3B8]">
              {activeFloorDef.modifierSummary} Las bajas sufridas en tu ejército persisten entre estratos.
            </p>

            {/* 2. Lista de Perks Activos */}
            <div className="mt-6 flex items-center justify-between border-b border-[#2A2F3A] pb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8] tabular-nums">
                PERKS ACTIVOS EN TU EJÉRCITO ({activePerks.length} / 6)
              </span>
            </div>

            <div className="divide-y divide-[#2A2F3A]">
              {activePerks.length === 0 ? (
                <div className="py-4 text-xs text-[#94A3B8]">
                  Sin perks activos aún. Supera el Piso 01 para equipar tu primera bendición.
                </div>
              ) : (
                activePerks.slice(0, 6).map(({ perk, stacks, scopeSummary }) => {
                  const isUnique = perk.stacking === 'unique';
                  return (
                    <div
                      key={perk.id}
                      className="flex items-start justify-between gap-3 py-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          <ScopeIcon18 scope={perk.scope} />
                        </div>
                        <div>
                          <div className="font-display text-[14px] font-semibold leading-tight text-[#F4F1EA]">
                            {perk.name}
                          </div>
                          <div className="mt-1 text-[12px] text-[#94A3B8]">
                            {scopeSummary}
                          </div>
                          {!isUnique && (
                            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                              Acumulable
                            </div>
                          )}
                        </div>
                      </div>

                      {isUnique ? (
                        <span className="shrink-0 rounded-[2px] border border-[#94A3B8] px-[6px] py-[2px] font-mono text-[10px] text-[#F4F1EA] tabular-nums">
                          Único [1/1]
                        </span>
                      ) : (
                        <span className="shrink-0 font-mono text-xs font-bold text-[#C8963E] tabular-nums">
                          ×{stacks}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 3. Pie de Columna */}
          <div className="border-t border-[#2A2F3A] bg-[#121417] px-6 py-4">
            <button
              type="button"
              disabled={!canStartSelectedFloor}
              onClick={() => onStartFloor(activeFloorDef)}
              className="h-[52px] w-full rounded-[2px] bg-[#C8963E] text-sm font-bold tracking-wide text-[#121417] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {canStartSelectedFloor
                ? `Iniciar combate del Piso ${run.currentFloor}`
                : `Piso activo: ${run.currentFloor}`}
            </button>
            <div className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#94A3B8]">
              A-C / SISTEMA 1.1
            </div>
          </div>
        </aside>

        {/* C. Escenario 3D Vertical Central y Derecho (calc(100vw - 340px)) */}
        <main className="relative min-w-0 flex-1 overflow-hidden bg-[#121417]">
          <SceneryBackdrop scene="obsidian" />
          <div className="absolute inset-0">
            <SceneryWebGLBoundary>
              <Canvas camera={{ position: [-0.45, 1.2, 9.2], fov: 38 }}>
                <TowerMonolithScene
                  currentFloor={currentStageFloor}
                  clearedFloors={run.clearedFloors}
                  accentHex={FACTION_ACCENTS[run.faction]}
                  onProjectedUpdate={handleProjectedUpdate}
                />
              </Canvas>
            </SceneryWebGLBoundary>
          </div>

          {/* 1px Leader Lines + Reticles SVG Overlay */}
          <svg
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-hidden="true"
          >
            {projectedNodes.map((node) => {
              const isCurrent = node.floor === currentStageFloor;
              const stroke = isCurrent ? '#C8963E' : '#2A2F3A';
              const targetX = node.side === 'right' ? node.x : node.x + 220;
              const targetY = node.y + 18;
              return (
                <g key={node.floor}>
                  <line
                    x1={node.anchorX}
                    y1={node.anchorY}
                    x2={targetX}
                    y2={targetY}
                    stroke={stroke}
                    strokeWidth={1}
                  />
                  {isCurrent ? (
                    <rect
                      x={node.anchorX - 5}
                      y={node.anchorY - 5}
                      width={10}
                      height={10}
                      fill="none"
                      stroke="#C8963E"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <circle
                      cx={node.anchorX}
                      cy={node.anchorY}
                      r={2.5}
                      fill="#94A3B8"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* 8 Projected Node Callouts */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {projectedNodes.map((node) => {
              const floorDef = V6_TOWER_FLOORS[node.floor - 1];
              const fNum = String(node.floor).padStart(2, '0');
              const isCurrent = node.floor === currentStageFloor;
              const isSelected = node.floor === activeFloorDef.floor;
              const isCleared = run.clearedFloors.some((floor) => getTowerStageFloor(floor) === node.floor);
              const isAltar = node.floor === 5 && !isCleared && !isCurrent;
              const isSummit = node.floor === 8;

              let titleText = `${fNum} · SELLADO`;
              let subText = 'ESTRATO BLOQUEADO';

              if (isCleared) {
                titleText = `${fNum} · COMPLETADO`;
                subText = 'RUTA ASEGURADA';
              } else if (isCurrent) {
                titleText = `${String(run.currentFloor).padStart(2, '0')} · ${floorDef.bossName.toUpperCase()} · ELO ${floorDef.elo}`;
                subText = 'ACTIVO · COMBATE DISPONIBLE';
              } else if (isAltar) {
                titleText = '05 · ALTAR DE RELIQUIAS · +1 PERK';
                subText = 'BIFURCACIÓN DE RECOMPENSA';
              } else if (isSummit) {
                titleText = '08 · ARQUITECTO DEL ÉTER · JEFE FINAL';
                subText = 'ENCUENTRO DE CIMA';
              }

              return (
                <button
                  key={node.floor}
                  type="button"
                  onClick={() => setSelectedFloorNum(node.floor)}
                  style={{
                    left: `clamp(12px, ${node.x}px, calc(100% - min(280px, 40%) - 12px))`,
                    top: `${node.y}px`,
                  }}
                  className={`pointer-events-auto absolute w-[min(280px,40%)] rounded-[2px] border px-3 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-[#C8963E] bg-[#121417]/95'
                      : 'border-[#2A2F3A] bg-[#121417]/90 hover:border-[#94A3B8]'
                  }`}
                >
                  <div
                    className={`font-mono text-[10px] font-semibold tracking-wider tabular-nums ${
                      isSelected ? 'text-[#C8963E]' : 'text-[#F4F1EA]'
                    }`}
                  >
                    {titleText}
                  </div>
                  <div className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-[#94A3B8]">
                    {subText}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Placa Superior Izquierda del Visor */}
          <div className="pointer-events-none absolute left-6 top-6 z-20 rounded-[2px] border border-[#2A2F3A] bg-[#121417]/95 px-4 py-2.5">
            <div className="font-display text-sm font-bold tracking-wide text-[#F4F1EA] tabular-nums">
              RACHA ACTUAL +{streakCount} · MAESTRÍA {run.masteryPoints ?? 0}
            </div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-[#94A3B8] tabular-nums">
              {run.runMode === 'infinite'
                ? `PISO ${run.currentFloor} · CICLO ${Math.floor((run.currentFloor - 1) / V6_TOWER_FLOORS.length) + 1} · `
                : `ESTRATO ${floorCode} / 08 · `}{FACTION_LABELS[run.faction]}
            </div>
          </div>

          {/* Tarjeta Flotante Inferior Derecha (width: 380px) */}
          <div className="pointer-events-none absolute bottom-6 right-6 z-20 w-[380px] rounded-[2px] border border-[#2A2F3A] bg-[#121417]/95 p-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8] tabular-nums">
              RECOMPENSA AL SUPERAR PISO {floorCode}:
            </div>
            <div className="mt-1 font-display text-[16px] font-bold text-[#F4F1EA]">
              Selección de 1 entre 3 Perks
            </div>
            <div className="mt-0.5 text-[12px] text-[#94A3B8]">
              filtrados por tus piezas sobrevivientes
            </div>
          </div>

          {/* Post-Floor Reward Selection Modal */}
          {showPerkDraft && (
            <PerkDraftModal
              run={run}
              choices={rolledChoices}
              onPickPerk={handlePickPerk}
              onReroll={handleReroll}
            />
          )}
        </main>
      </div>
    </div>
  );
};

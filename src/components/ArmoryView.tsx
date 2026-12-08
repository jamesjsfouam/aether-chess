import { SceneryBackdrop, SceneryWebGLBoundary } from './SceneryBackdrop';
import { STORY_MISSIONS } from '../engine/campaign';
import { getAbilityBalance } from '../config/balanceConfig';
import { PieceAnimationController } from './fx/PieceAnimationController';
import { STUDIO_ENVIRONMENT } from '../config/assets';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { ArrowLeft, Film, Shield, Trophy, Zap } from 'lucide-react';
import { ABILITIES, PIECE_LABELS, getAbilityForPiece } from '../engine/factions';
import type { FactionId, GameMode, PieceType } from '../engine/types';
import { DynamicPieceLoader } from './three/DynamicPieceLoader';
import { BoardMotionPreview } from './BoardMotionPreview';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

interface Props {
  initialFaction?: Exclude<FactionId, 'classic'>;
  gameMode: GameMode;
  onBack: () => void;
  onEquipFaction: (faction: Exclude<FactionId, 'classic'>) => void;
  onOpenFinisherGallery: () => void;
  onOpenMastery: () => void;
}

const ROLES: { type: PieceType; roleSub: string }[] = [
  { type: 'p', roleSub: 'Vanguardia · Línea frontal' },
  { type: 'n', roleSub: 'Asalto · Salto táctico' },
  { type: 'b', roleSub: 'Artillería · Diagonal larga' },
  { type: 'r', roleSub: 'Bastión · Columna y fila' },
  { type: 'q', roleSub: 'Soberana · Control total' },
  { type: 'k', roleSub: 'Nexo · Pieza comandante' },
];

const FACTION_META: Record<
  Exclude<FactionId, 'classic'>,
  { code: string; name: string; sub: string; color: string }
> = {
  future: { code: '01', name: 'HORIZONTE', sub: 'Protocolo Aethelgard', color: '#2B7FFF' },
  medieval: { code: '02', name: 'VALDRIS', sub: 'Juramento de Hierro', color: '#C8963E' },
  alien: { code: '03', name: 'XYLAR', sub: 'Mente Colmena', color: '#1F8A70' },
};

const ArmoryPedestalScene: React.FC<{
  faction: Exclude<FactionId, 'classic'>;
  pieceType: PieceType;
  pieceColor: 'w' | 'b';
  vfxPulseId: number;
}> = ({ faction, pieceType, pieceColor, vfxPulseId }) => {
  const scene = useThree((state) => state.scene);
  const lastPlayed = useRef(vfxPulseId);
  const accent = FACTION_META[faction].color;

  useEffect(() => {
    if (lastPlayed.current === vfxPulseId) return;
    lastPlayed.current = vfxPulseId;
    const effects = new PieceAnimationController(scene, () => {});
    const actions = {
      future: { p: 'laser_lock', n: 'warp_jump', b: 'laser_fire', r: 'blessing', q: 'singularity_pulse', k: 'call_to_arms' },
      medieval: { p: 'shield_bounce', n: 'dragon_breath', b: 'blessing', r: 'blessing', q: 'singularity_pulse', k: 'call_to_arms' },
      alien: { p: 'spore_egg_plant', n: 'warp_jump', b: 'mind_control', r: 'shield_bounce', q: 'singularity_pulse', k: 'call_to_arms' },
    } as const;
    const destination = { x: 1.2, z: -0.22 };
    effects.ability(actions[faction][pieceType], faction, { x: 0, z: 0 }, destination,
      [{ x: -0.8, z: 0.4 }, destination, { x: 0, z: -0.9 }, { x: 0.7, z: 0.72 }, { x: -1.04, z: -0.55 }]);
    return () => effects.clear();
  }, [scene, faction, pieceType, vfxPulseId]);

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 7, 4]} intensity={1.8} color="#F4F1EA" />
      <directionalLight position={[-4, 4, -4]} intensity={1.1} color={accent} />

      <group position={[0, -1.05, 0]}>
        {/* Circular mineral pedestal */}
        <mesh position={[0, -0.14, 0]} receiveShadow>
          <cylinderGeometry args={[1.45, 1.65, 0.28, 48]} />
          <meshStandardMaterial color="#1A1D23" metalness={0.35} roughness={0.48} />
        </mesh>

        <group scale={1.7}>
          <DynamicPieceLoader faction={faction} pieceType={pieceType} color={pieceColor} />
        </group>
      </group>

      <OrbitControls autoRotate autoRotateSpeed={0.48} enableDamping enablePan={false} minDistance={2.8} maxDistance={6.5} target={[0, -0.15, 0]} />
      <Suspense fallback={null}><Environment files={STUDIO_ENVIRONMENT} environmentIntensity={0.72} /></Suspense>
    </>
  );
};

export const ArmoryView: React.FC<Props> = ({
  initialFaction = 'future',
  gameMode,
  onBack,
  onEquipFaction,
  onOpenFinisherGallery,
  onOpenMastery,
}) => {
  const [faction, setFaction] = useState<Exclude<FactionId, 'classic'>>(initialFaction);
  const [pieceType, setPieceType] = useState<PieceType>('k');
  const [pieceColor, setPieceColor] = useState<'w' | 'b'>('w');
  const [vfxPulseId, setVfxPulseId] = useState(0);
  const [showMotion, setShowMotion] = useState(false);

  const abilityId = getAbilityForPiece(faction, pieceType, gameMode);
  const ability = abilityId ? ABILITIES[abilityId] : null;
  const fMeta = FACTION_META[faction];
  const dossier = STORY_MISSIONS.find((entry) => entry.faction === faction && entry.unlockedRole === pieceType)?.unitDossier;
  const balance = getAbilityBalance(faction, pieceType);

  if (showMotion) {
    return <BoardMotionPreview initialFamily={faction} initialRole={pieceType} onBack={() => setShowMotion(false)} />;
  }

  return (
    <main data-studio-view="armory" className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#121417] text-[#F4F1EA]">
      {/* Top Bar (52px — Figma 09 · Armero / v1.1) */}
      <header className="relative z-20 flex h-[52px] shrink-0 items-center justify-between border-b border-[#2A2F3A] bg-[#121417] px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 text-xs font-medium text-[#94A3B8] transition hover:border-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
          >
            <ArrowLeft size={15} strokeWidth={1.75} />
            Volver
          </button>
          <span className="font-display text-sm font-bold text-[#F4F1EA]">
            Armero
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenFinisherGallery}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 text-xs font-medium text-[#94A3B8] hover:border-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
          >
            <Film size={14} strokeWidth={1.75} /> Ejecuciones
          </button>
          <button
            type="button"
            onClick={onOpenMastery}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 text-xs font-medium text-[#94A3B8] hover:border-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
          >
            <Trophy size={14} strokeWidth={1.75} /> Hazañas
          </button>
          <button type="button" className="studio-button" onClick={() => setShowMotion(true)}>
            Animaciones en tablero
          </button>
        </div>
      </header>

      {/* 3-Column Studio Workspace: 280px Left | Center 3D Viewer | 320px Right */}
      <div className="armory-layout relative z-10 flex min-h-0 flex-1">
        {/* Left Column (280px) */}
        <aside className="flex h-full w-[220px] shrink-0 xl:w-[280px] flex-col justify-between border-r border-[#2A2F3A] bg-[#121417]">
          <div className="armory-roles min-h-0 flex-1 overflow-y-auto p-3 space-y-1.5">
            {ROLES.map(({ type, roleSub }) => {
              const active = pieceType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPieceType(type)}
                  style={{ borderColor: active ? '#C8963E' : '#2A2F3A' }}
                  className={`flex min-h-[52px] w-full items-center gap-3 rounded-[2px] border px-3 py-2 text-left transition cursor-pointer ${
                    active ? 'bg-[#1A1D23]' : 'bg-[#121417] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23]">
                    <FactionPieceSVG type={type} faction={faction} color={pieceColor} className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#F4F1EA]">{PIECE_LABELS[type]}</div>
                    <div className="truncate text-[10px] text-[#94A3B8]">{roleSub}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Material Switcher + Equip CTA */}
          <div className="space-y-2.5 border-t border-[#2A2F3A] p-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1">
              <button
                type="button"
                onClick={() => setPieceColor('w')}
                className={`min-h-[36px] rounded-[2px] font-mono text-[11px] font-medium transition cursor-pointer ${
                  pieceColor === 'w'
                    ? 'bg-[#F4F1EA] text-[#121417]'
                    : 'text-[#94A3B8] hover:text-[#F4F1EA]'
                }`}
              >
                MARFIL
              </button>
              <button
                type="button"
                onClick={() => setPieceColor('b')}
                className={`min-h-[36px] rounded-[2px] font-mono text-[11px] font-medium transition cursor-pointer ${
                  pieceColor === 'b'
                    ? 'bg-[#121417] text-[#F4F1EA] border border-[#2A2F3A]'
                    : 'text-[#94A3B8] hover:text-[#F4F1EA]'
                }`}
              >
                OBSIDIANA
              </button>
            </div>

            <button
              type="button"
              onClick={() => onEquipFaction(faction)}
              className="flex min-h-[48px] w-full items-center justify-center rounded-[2px] bg-[#C8963E] px-4 text-sm font-medium text-[#121417] transition hover:bg-[#d6a348] cursor-pointer"
            >
              Equipar facción
            </button>
          </div>
        </aside>

        {/* Center 3D Studio Viewer */}
        <section className="armory-viewer relative min-w-0 flex-1 bg-[#121417]">
          <SceneryBackdrop scene="studio" />
          <SceneryWebGLBoundary>
            <Canvas
              dpr={1}
              camera={{ position: [0, 1.4, 4.2], fov: 40 }}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
              onCreated={({ gl }) => {
                gl.toneMappingExposure = 0.88;
              }}
            >
              <Suspense fallback={null}>
                <ArmoryPedestalScene
                  faction={faction}
                  pieceType={pieceType}
                  pieceColor={pieceColor}
                  vfxPulseId={vfxPulseId}
                />
              </Suspense>
            </Canvas>
          </SceneryWebGLBoundary>

          {/* Bottom 3 Faction Selector Plates */}
          <div className="armory-families pointer-events-auto absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-2.5">
            {(['future', 'medieval', 'alien'] as const).map((f) => {
              const meta = FACTION_META[f];
              const active = faction === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFaction(f)}
                  style={{ borderColor: active ? meta.color : '#2A2F3A' }}
                  className={`flex w-[min(16vw,180px)] min-w-0 flex-col gap-0.5 rounded-[2px] bg-[#121417]/95 px-3 py-2 text-left transition cursor-pointer ${
                    active ? 'border-2' : 'border hover:border-[#94A3B8]'
                  }`}
                >
                  <span
                    className="font-mono text-[11px] font-medium"
                    style={{ color: active ? meta.color : '#F4F1EA' }}
                  >
                    {meta.code} · {meta.name}
                  </span>
                  <span className="text-[10px] text-[#94A3B8]">{meta.sub}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Technical Dossier Column (320px) */}
        <aside className="flex h-full w-[270px] shrink-0 xl:w-[320px] flex-col justify-between gap-4 overflow-y-auto border-l border-[#2A2F3A] bg-[#121417] p-5">
          <div className="space-y-5">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest" style={{ color: fMeta.color }}>
                {fMeta.name}
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F4F1EA]">
                {dossier?.unitName ?? PIECE_LABELS[pieceType]}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                {dossier?.history}
              </p>
            </div>

            <div className="space-y-3 border-t border-[#2A2F3A] pt-4">
              <div className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F4F1EA]">
                    <Shield size={14} strokeWidth={1.75} style={{ color: fMeta.color }} />
                    {ability?.name ?? 'Sin habilidad activa'}
                  </span>
                  {ability && (
                    <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                      {balance.energyCost} E · CD {ability.cooldownMax}t
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#94A3B8]">
                  {ability?.description ?? 'Unidad clásica sin modificador activo.'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVfxPulseId((n) => n + 1)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-4 text-xs font-medium text-[#F4F1EA] transition hover:border-[#94A3B8] cursor-pointer"
          >
            <Zap size={15} strokeWidth={1.75} style={{ color: fMeta.color }} />
            Probar habilidad en visor
          </button>
        </aside>
      </div>
    </main>
  );
};

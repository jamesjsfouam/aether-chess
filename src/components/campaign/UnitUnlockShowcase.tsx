import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import type { FactionId, PieceType } from '../../engine/types';
import { ABILITIES, FACTION_LORE_BIBLE, getAbilityForPiece } from '../../engine/factions';
import type { MissionUnitDossier } from '../../engine/campaign';
import { DynamicPieceLoader } from '../three/DynamicPieceLoader';
import { PieceAmbientParticles } from '../three/PieceAmbientParticles';

interface Props {
  faction: Exclude<FactionId, 'classic'>;
  pieceType: PieceType;
  dossier: MissionUnitDossier;
}

const RIM_COLORS: Record<Exclude<FactionId, 'classic'>, string> = {
  future: '#38bdf8',
  medieval: '#f59e0b',
  alien: '#10b981',
};

export const UnitUnlockShowcase: React.FC<Props> = ({
  faction,
  pieceType,
  dossier,
}) => {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
    const t = window.setTimeout(() => setRevealed(true), 600);
    return () => window.clearTimeout(t);
  }, [faction, pieceType]);

  const abilityId = getAbilityForPiece(faction, pieceType, 'tactical');
  const ability = abilityId ? ABILITIES[abilityId] : null;
  const loreEntry = FACTION_LORE_BIBLE[faction].units[pieceType];
  const rim = RIM_COLORS[faction];

  return (
    <div
      data-testid="unit-unlock-showcase"
      className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-950/85"
    >
      {/* 360° 3D Rotating Unit Stage */}
      <div className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#080d17]">
        <Canvas dpr={[1, 1.5]} camera={{ position: [1.55, 1.25, 2.05], fov: 36 }}>
          <ambientLight intensity={0.75} />
          <directionalLight position={[2, 4, 2]} intensity={2.4} color="#f8fafc" />
          <directionalLight position={[-2, 2.5, -2]} intensity={2.1} color={rim} />
          <DynamicPieceLoader faction={faction} pieceType={pieceType} color="w" />
          <PieceAmbientParticles faction={faction} count={18} radius={0.45} />
          <OrbitControls
            target={[0, 0.48, 0]}
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={2.6}
          />
        </Canvas>

        {/* Faction Atmospheric Sweep */}
        {faction === 'future' && (
          <motion.div
            aria-hidden="true"
            initial={{ y: '-100%' }}
            animate={{ y: '220%' }}
            transition={{ repeat: Infinity, duration: 2.4, ease: 'linear' }}
            className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-sky-400/20 to-transparent"
          />
        )}
        {faction === 'medieval' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-amber-500/20 to-transparent"
          />
        )}
        {faction === 'alien' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-emerald-500/20 via-purple-500/10 to-transparent"
          />
        )}

        <div className="pointer-events-none absolute top-2.5 left-3 rounded-lg border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-sky-300 backdrop-blur-md">
          NUEVA UNIDAD DESBLOQUEADA
        </div>
        {!revealed && (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="absolute top-2.5 right-3 rounded-lg border border-white/20 bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
          >
            Saltar
          </button>
        )}
      </div>

      {/* Mask-Revealed Dossier & Synergy */}
      <motion.div
        key={`${faction}-${pieceType}`}
        initial={{ opacity: 0.35, clipPath: 'inset(0 0 18% 0)' }}
        animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: revealed ? 0.15 : 0.6, ease: 'easeOut' }}
        className="space-y-2 p-3.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {dossier.codename}
            </div>
            <h3 className="font-display text-base font-black text-white">
              {dossier.unitName}
            </h3>
          </div>
          {ability && (
            <span className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
              {ability.name} · {ability.shortTag}
            </span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-slate-300">{loreEntry.lore}</p>

        <div className="rounded-xl border border-white/10 bg-black/35 p-2.5 text-[11px] leading-snug text-slate-200">
          <span className="font-bold text-amber-300">Habilidad:</span> {dossier.tacticalSummary}
        </div>

        <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-2.5 text-[11px] leading-snug text-emerald-200">
          <span className="font-bold uppercase tracking-wider text-emerald-300">Sinergia:</span>{' '}
          {dossier.synergyTip}
        </div>
      </motion.div>
    </div>
  );
};

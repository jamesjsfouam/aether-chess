import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { DeckConfig, FactionId, PieceType, RelicId } from '../engine/types';
import { ABILITIES, FACTIONS, getAbilityForPiece } from '../engine/factions';
import { RELICS, pickThreeRelics } from '../engine/campaign';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';
import { RelicIcon, TowerSpireIcon } from './icons/CustomIcons';
import { triggerRelicBurst } from '../services/externalMedia';

interface RelicDraftModalProps {
  clearedFloor: number;
  ownedRelics: RelicId[];
  currentDeck: DeckConfig;
  overpoweredSlots: Partial<Record<PieceType, boolean>>;
  maxEnergyBudget: number;
  onConfirmRelic: (
    relicId: RelicId,
    upgradedSlot?: PieceType,
    updatedDeck?: DeckConfig
  ) => void;
}

const SLOT_ORDER: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];
const PLAYABLE_FACTIONS: Exclude<FactionId, 'classic'>[] = ['future', 'medieval', 'alien'];
const PIECE_LABELS: Record<PieceType, string> = {
  p: 'Peón',
  n: 'Caballo',
  b: 'Alfil',
  r: 'Torre',
  q: 'Dama',
  k: 'Rey',
};

export const RelicDraftModal: React.FC<RelicDraftModalProps> = ({
  clearedFloor,
  ownedRelics,
  currentDeck,
  overpoweredSlots,
  maxEnergyBudget,
  onConfirmRelic,
}) => {
  const choices = useMemo(() => pickThreeRelics(ownedRelics), [ownedRelics]);
  const [selectedRelic, setSelectedRelic] = useState<RelicId | null>(null);
  const [upgradeSlot, setUpgradeSlot] = useState<PieceType | null>(null);
  const [draftDeck, setDraftDeck] = useState<DeckConfig>(() => ({
    ...currentDeck,
    slots: { ...currentDeck.slots },
  }));
  const [reconfiguredSlot, setReconfiguredSlot] = useState<PieceType | null>(null);

  const handleSelectCard = (rid: RelicId) => {
    setSelectedRelic(rid);
    if (rid !== 'cross_recruitment' && rid !== 'energy_reserve') {
      triggerRelicBurst();
      onConfirmRelic(rid);
    }
  };

  const handleConfirmCrossRecruitment = () => {
    if (!upgradeSlot) return;
    onConfirmRelic('cross_recruitment', upgradeSlot);
  };

  const handleSwapFaction = (pt: PieceType, faction: Exclude<FactionId, 'classic'>) => {
    if (reconfiguredSlot && reconfiguredSlot !== pt) return;
    setDraftDeck((prev) => ({
      ...prev,
      slots: { ...prev.slots, [pt]: faction },
    }));
    setReconfiguredSlot(pt);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="hud-panel w-full max-w-4xl rounded-3xl border border-amber-400/35 p-6 shadow-[0_25px_70px_rgba(0,0,0,0.7)] sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <TowerSpireIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-300">
                PISO {clearedFloor} SUPERADO
              </p>
              <h2 className="font-display text-2xl font-black text-white">
                RECOMPENSA DE RELIQUIA
              </h2>
            </div>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300">
            Elige 1 Reliquia para el resto de la incursión
          </span>
        </div>

        {!selectedRelic && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {choices.map((rid) => {
              const relic = RELICS[rid];
              return (
                <button
                  key={rid}
                  type="button"
                  onClick={() => handleSelectCard(rid)}
                  className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-slate-900/80 p-5 text-left transition hover:-translate-y-1 hover:border-amber-400/60 hover:bg-slate-900 hover:shadow-[0_12px_30px_rgba(245,158,11,0.18)] cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300 transition group-hover:border-amber-400/50 group-hover:text-amber-300">
                        <RelicIcon relicId={rid} className="h-6 w-6" />
                      </div>
                      <span className="rounded bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-slate-400">
                        RELIQUIA
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-white">
                      {relic.name}
                    </h3>
                    <p className="mt-1.5 text-[11px] italic text-slate-400">{relic.lore}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-200">
                      {relic.effectText}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    <span>EQUIPAR RELIQUIA</span>
                    <Check className="h-4 w-4 opacity-0 transition group-hover:opacity-100" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selectedRelic === 'cross_recruitment' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              Selecciona 1 ranura de tu Formación para mejorar su habilidad a la versión{' '}
              <span className="font-black">OVERPOWERED</span> sin coste adicional.
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {SLOT_ORDER.map((pt) => {
                const faction = currentDeck.slots[pt];
                const alreadyOp = Boolean(overpoweredSlots[pt]);
                const opId = getAbilityForPiece(faction, pt, 'overpowered');
                const opAbility = opId ? ABILITIES[opId] : null;
                const isSelected = upgradeSlot === pt;
                return (
                  <button
                    key={pt}
                    type="button"
                    disabled={alreadyOp}
                    onClick={() => setUpgradeSlot(pt)}
                    className={`flex flex-col items-center rounded-2xl border p-3 text-center transition cursor-pointer ${
                      alreadyOp
                        ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-40'
                        : isSelected
                        ? 'border-rose-400 bg-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.25)]'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/30'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {PIECE_LABELS[pt]}
                    </span>
                    <div className="my-2 h-11 w-11">
                      <FactionPieceSVG type={pt} faction={faction} />
                    </div>
                    <span className="text-[11px] font-bold text-white">{opAbility?.name ?? 'Poder'}</span>
                    <span className="mt-1 text-[9px] text-rose-300">
                      {alreadyOp ? 'Ya mejorada' : 'OVERPOWERED'}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedRelic(null);
                  setUpgradeSlot(null);
                }}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5 cursor-pointer"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={!upgradeSlot}
                onClick={handleConfirmCrossRecruitment}
                className="rounded-xl bg-rose-500 px-5 py-2 text-xs font-black uppercase tracking-wider text-white transition hover:bg-rose-400 disabled:opacity-40 cursor-pointer"
              >
                Confirmar Mejora
              </button>
            </div>
          </div>
        )}

        {selectedRelic === 'energy_reserve' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              Tu presupuesto máximo aumenta a{' '}
              <span className="font-black">{maxEnergyBudget + 3} de Energía</span>. Puedes
              reconfigurar 1 ranura ahora o continuar con tu formación actual.
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {SLOT_ORDER.map((pt) => {
                const currentFaction = draftDeck.slots[pt];
                const lockedOther = reconfiguredSlot !== null && reconfiguredSlot !== pt;
                const factionName = FACTIONS[currentFaction].name;
                return (
                  <div
                    key={pt}
                    className={`rounded-2xl border p-3 ${
                      lockedOther
                        ? 'border-white/5 bg-white/[0.02] opacity-50'
                        : 'border-white/15 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-white">
                        {PIECE_LABELS[pt]}
                      </span>
                      <span className="text-[10px] font-semibold text-cyan-300">
                        {factionName}
                      </span>
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      {PLAYABLE_FACTIONS.map((fid) => (
                        <button
                          key={fid}
                          type="button"
                          disabled={lockedOther}
                          onClick={() => handleSwapFaction(pt, fid)}
                          className={`flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold transition cursor-pointer ${
                            currentFaction === fid
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {FACTIONS[fid].name.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedRelic(null);
                  setReconfiguredSlot(null);
                  setDraftDeck({ ...currentDeck, slots: { ...currentDeck.slots } });
                }}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5 cursor-pointer"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={() => onConfirmRelic('energy_reserve', undefined, draftDeck)}
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-amber-400 cursor-pointer"
              >
                Confirmar y Continuar
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

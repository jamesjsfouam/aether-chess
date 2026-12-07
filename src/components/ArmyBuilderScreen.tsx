import { ArmoryModel } from './three/ArmoryModel';
import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import {
  ABILITIES,
  FACTIONS,
  FACTION_LORE_BIBLE,
  PIECE_LABELS,
  TACTICAL_ENERGY_BUDGET,
  UNIT_CATALOG_META,
  autoCompleteBalancedDeck,
  computeDeckMode,
  getAbilityForPiece,
  getPieceDisplayName,
} from '../engine/factions';
import type { DeckConfig, FactionId, GameMode, PieceType } from '../engine/types';
import {
  AlienEmblemIcon,
  AutoFillIcon,
  CooldownDialIcon,
  EnergyCellIcon,
  FutureEmblemIcon,
  MedievalEmblemIcon,
  OverpoweredSurgeIcon,
  PresetDiskIcon,
  TacticalCrossIcon,
} from './icons/CustomIcons';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

export type PartialDeckSlots = Record<PieceType, Exclude<FactionId, 'classic'> | null>;

interface Props {
  slots: PartialDeckSlots;
  gameMode: GameMode;
  onChangeSlots: (next: PartialDeckSlots) => void;
  onSelectInspectedFaction?: (f: Exclude<FactionId, 'classic'>) => void;
  maxBudget?: number;
  allowModelPreview?: boolean;
}

type FamilyTab = 'all' | 'future' | 'medieval' | 'alien';

const PIECE_ORDER: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];
const FAMILIES: Exclude<FactionId, 'classic'>[] = ['future', 'medieval', 'alien'];
const PRESETS_STORAGE_KEY = 'aether_chess_army_presets_v1';

const FAMILY_BORDER_GLOW: Record<Exclude<FactionId, 'classic'>, string> = {
  future: 'border-cyan-400/50 hover:border-cyan-300 shadow-[inset_0_0_16px_rgba(34,211,238,0.1)]',
  medieval: 'border-amber-500/50 hover:border-amber-300 shadow-[inset_0_0_16px_rgba(245,158,11,0.1)]',
  alien: 'border-emerald-500/50 hover:border-purple-400 shadow-[inset_0_0_16px_rgba(16,185,129,0.1)]',
};

function renderFamilyEmblem(f: Exclude<FactionId, 'classic'>, className = 'h-4 w-4') {
  if (f === 'future') return <FutureEmblemIcon className={className} />;
  if (f === 'medieval') return <MedievalEmblemIcon className={className} />;
  return <AlienEmblemIcon className={className} />;
}

export const ArmyBuilderScreen: React.FC<Props> = ({
  slots,
  gameMode,
  onChangeSlots,
  onSelectInspectedFaction,
  maxBudget = TACTICAL_ENERGY_BUDGET,
  allowModelPreview = false,
}) => {
  const [preview3d, setPreview3d] = useState(false);
  const [previewBlack, setPreviewBlack] = useState(false);
  const [familyTab, setFamilyTab] = useState<FamilyTab>('all');
  const [inspected, setInspected] = useState<{
    faction: Exclude<FactionId, 'classic'>;
    type: PieceType;
  }>({ faction: slots.q ?? 'future', type: 'q' });

  const [presets, setPresets] = useState<(DeckConfig['slots'] | null)[]>([null, null, null]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 3) {
          setPresets(parsed);
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
  }, []);

  const isOp = gameMode === 'overpowered';

  const totalEnergy = useMemo(() => {
    let sum = 0;
    for (const pt of PIECE_ORDER) {
      const f = slots[pt];
      if (f) sum += UNIT_CATALOG_META[f][pt].cost;
    }
    return sum;
  }, [slots]);

  const overBudget = !isOp && totalEnergy > maxBudget;
  const energyPct = Math.min(100, Math.round((totalEnergy / maxBudget) * 100));

  const catalogUnits = useMemo(() => {
    const list: { faction: Exclude<FactionId, 'classic'>; type: PieceType }[] = [];
    const targetFamilies = familyTab === 'all' ? FAMILIES : [familyTab];
    for (const f of targetFamilies) {
      for (const pt of PIECE_ORDER) {
        list.push({ faction: f, type: pt });
      }
    }
    return list;
  }, [familyTab]);

  const handleEquipUnit = (f: Exclude<FactionId, 'classic'>, pt: PieceType) => {
    setInspected({ faction: f, type: pt });
    onSelectInspectedFaction?.(f);
    onChangeSlots({ ...slots, [pt]: f });
  };

  const handleUnequipSlot = (pt: PieceType) => {
    onChangeSlots({ ...slots, [pt]: null });
  };

  const handleAutoComplete = () => {
    const balanced = autoCompleteBalancedDeck();
    onChangeSlots(balanced);
    onSelectInspectedFaction?.(computeDeckMode(balanced) === 'mixed' ? 'future' : balanced.q);
  };

  const handleClear = () => {
    onChangeSlots({ p: null, n: null, b: null, r: null, q: null, k: null });
  };

  const handleSavePreset = (idx: number) => {
    if (!PIECE_ORDER.every((pt) => slots[pt] !== null)) return;
    const complete = slots as DeckConfig['slots'];
    const next = [...presets];
    next[idx] = { ...complete };
    setPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota
    }
  };

  const handleLoadPreset = (idx: number) => {
    const saved = presets[idx];
    if (!saved) return;
    onChangeSlots({ ...saved });
  };

  const inspectedMeta = UNIT_CATALOG_META[inspected.faction][inspected.type];
  const inspectedFactionMeta = FACTIONS[inspected.faction];
  const inspectedBible = FACTION_LORE_BIBLE[inspected.faction];
  const inspectedUnitLore = inspectedBible.units[inspected.type];
  const inspectedAbilityId = getAbilityForPiece(inspected.faction, inspected.type, gameMode);
  const inspectedAbility = inspectedAbilityId ? ABILITIES[inspectedAbilityId] : null;
  const inspectedTitle = getPieceDisplayName(gameMode, inspected.faction, inspected.type);

  return (
    <div className="space-y-3.5">
      {/* TOP TRAY: PvZ-style "Tu Formación de Batalla" (6 Fixed Slots) */}
      <div className="rounded-md border border-[#3c3a37] bg-[#14161b] p-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Tu Formación de Batalla
            </span>
            <div className="flex items-center gap-1.5 rounded border border-[#3c3a37] bg-[#1e2028] px-2.5 py-1 text-[11px] font-bold tabular-nums">
              <EnergyCellIcon className={`h-3.5 w-3.5 ${overBudget ? 'text-rose-400' : 'text-[#a3d160]'}`} />
              {isOp ? (
                <span className="text-amber-300">Energía Ilimitada (Overpowered)</span>
              ) : (
                <span className={overBudget ? 'text-rose-400' : 'text-[#dad8d6]'}>
                  {totalEnergy} / {maxBudget} Energía
                </span>
              )}
            </div>
          </div>

          {/* Presets & Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="inline-flex items-center rounded border border-[#3c3a37] bg-[#1c1f26]">
                <button
                  onClick={() => handleLoadPreset(idx)}
                  disabled={!presets[idx]}
                  title={presets[idx] ? `Cargar Mazo ${idx + 1}` : `Mazo ${idx + 1} vacío`}
                  className="px-2 py-1 text-[10px] font-bold text-[#dad8d6] hover:bg-[#2a2e38] disabled:opacity-40 cursor-pointer"
                >
                  Mazo {idx + 1}
                </button>
                <button
                  onClick={() => handleSavePreset(idx)}
                  disabled={!PIECE_ORDER.every((pt) => slots[pt] !== null)}
                  title={`Guardar formación en Mazo ${idx + 1}`}
                  className="border-l border-[#3c3a37] px-1.5 py-1 text-[#a3d160] hover:bg-[#2a2e38] disabled:opacity-35 cursor-pointer"
                >
                  <PresetDiskIcon className="h-3 w-3" />
                </button>
              </div>
            ))}

            <button
              onClick={handleAutoComplete}
              className="inline-flex items-center gap-1 rounded border border-[#5a7a3a] bg-[#2a381f] px-2.5 py-1 text-[10px] font-bold text-[#a3d160] hover:bg-[#364728] cursor-pointer"
            >
              <AutoFillIcon className="h-3 w-3" /> Autocompletar Equilibrado
            </button>

            <button
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded border border-[#3c3a37] bg-[#1e2028] px-2 py-1 text-[10px] font-bold text-[#989590] hover:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" /> Limpiar
            </button>
          </div>
        </div>

        {/* Energy Meter Bar (Tactical Mode) */}
        {!isOp && (
          <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#242730]">
            <div
              className={`h-full transition-all duration-300 ${
                overBudget ? 'bg-rose-500' : 'bg-[#81b64c]'
              }`}
              style={{ width: `${energyPct}%` }}
            />
          </div>
        )}

        {/* 6 Fixed Role Slots */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {PIECE_ORDER.map((pt) => {
            const equippedFaction = slots[pt];
            const cost = equippedFaction ? UNIT_CATALOG_META[equippedFaction][pt].cost : null;
            return (
              <div
                key={pt}
                className={`relative flex h-[92px] flex-col items-center justify-between rounded-md border p-1.5 transition ${
                  equippedFaction
                    ? `bg-[#1d2028] ${FAMILY_BORDER_GLOW[equippedFaction]}`
                    : 'border-dashed border-[#3c3a37] bg-[#121418]'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[9px] font-extrabold uppercase tracking-wider text-[#989590]">
                  <span>{PIECE_LABELS[pt]}</span>
                  {cost !== null && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#111317] px-1 py-0.5 text-[9px] font-black tabular-nums text-[#a3d160]">
                      {cost}
                    </span>
                  )}
                </div>

                {equippedFaction ? (
                  <button
                    onClick={() => handleUnequipSlot(pt)}
                    title="Clic para retirar al catálogo"
                    className="group relative flex h-12 w-full items-center justify-center cursor-pointer"
                  >
                    <motion.div
                      layoutId={`pvz-unit-${equippedFaction}-${pt}`}
                      className="h-11 w-11"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    >
                      <FactionPieceSVG
                        type={pt}
                        faction={equippedFaction}
                        overpowered={isOp}
                      />
                    </motion.div>
                    <span className="absolute -bottom-0.5 left-0.5">
                      {renderFamilyEmblem(equippedFaction, 'h-3.5 w-3.5')}
                    </span>
                    <span className="pointer-events-none absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition text-rose-400">
                      <TacticalCrossIcon className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-[10px] font-semibold text-[#5b5e66]">
                    Vacío
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SPLIT BOTTOM PANEL: Catalog (Left) + Lore & Ability Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-3">
        {/* LEFT: Unit Catalog with Family Tabs */}
        <div className="rounded-md border border-[#3c3a37] bg-[#14161b] p-3 flex flex-col">
          <div className="mb-2.5 flex flex-wrap gap-1 border-b border-[#2b2e38] pb-2">
            {(
              [
                { id: 'all' as FamilyTab, label: 'Todas' },
                { id: 'future' as FamilyTab, label: 'Imperio del Futuro' },
                { id: 'medieval' as FamilyTab, label: 'Reino Medieval' },
                { id: 'alien' as FamilyTab, label: 'Enjambre Alienígena' },
              ] as const
            ).map((t) => {
              const active = familyTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setFamilyTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    active
                      ? 'bg-[#81b64c] text-[#111b0d]'
                      : 'bg-[#1e2028] text-[#989590] hover:text-white'
                  }`}
                >
                  {t.id !== 'all' && renderFamilyEmblem(t.id, 'h-3.5 w-3.5')}
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-[240px] overflow-y-auto pr-1">
            {catalogUnits.map(({ faction, type }) => {
              const isEquipped = slots[type] === faction;
              const cost = UNIT_CATALOG_META[faction][type].cost;
              const name = getPieceDisplayName(gameMode, faction, type);
              const isInspected = inspected.faction === faction && inspected.type === type;

              return (
                <button
                  key={`${faction}-${type}`}
                  onMouseEnter={() => setInspected({ faction, type })}
                  onClick={() =>
                    isEquipped ? handleUnequipSlot(type) : handleEquipUnit(faction, type)
                  }
                  className={`spotlight-card relative flex flex-col items-center rounded-md border p-2 text-center transition cursor-pointer ${
                    isEquipped
                      ? 'border-[#81b64c] bg-[#24301c]'
                      : isInspected
                      ? `bg-[#22252f] ${FAMILY_BORDER_GLOW[faction]}`
                      : `bg-[#1a1c23] ${FAMILY_BORDER_GLOW[faction]}`
                  }`}
                >
                  <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 py-0.2 text-[9px] font-black tabular-nums text-[#a3d160]">
                    {cost}
                  </span>
                  <span className="absolute top-1 left-1">
                    {renderFamilyEmblem(faction, 'h-3 w-3')}
                  </span>

                  <div className="mt-2 h-11 w-11 flex items-center justify-center">
                    {!isEquipped ? (
                      <motion.div
                        layoutId={`pvz-unit-${faction}-${type}`}
                        className="h-11 w-11"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      >
                        <FactionPieceSVG type={type} faction={faction} overpowered={isOp} />
                      </motion.div>
                    ) : (
                      <span className="text-[9px] font-bold uppercase text-[#a3d160]">
                        Equipada
                      </span>
                    )}
                  </div>

                  <div className="mt-1 w-full truncate text-[9px] font-bold text-[#dad8d6]">
                    {name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Lore & Ability Inspection Viewer */}
        <div className="rounded-md border border-[#3c3a37] bg-[#14161b] p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-start gap-3">
              <motion.div
                key={`${inspected.faction}-${inspected.type}`}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22 }}
                className={`h-16 w-16 shrink-0 rounded-md border bg-[#1d2028] p-1.5 ${
                  FAMILY_BORDER_GLOW[inspected.faction]
                }`}
              >
                <FactionPieceSVG
                  type={inspected.type}
                  faction={inspected.faction}
                  overpowered={isOp}
                />
              </motion.div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {renderFamilyEmblem(inspected.faction, 'h-4 w-4')}
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#989590]">
                    {inspectedFactionMeta.name}
                  </span>
                </div>
                <h3 className="font-display mt-0.5 text-base font-bold text-white truncate">
                  {inspectedTitle}
                </h3>
                <div className="mt-0.5 flex items-center gap-2 text-[10px] font-semibold text-[#a3d160]">
                  <span>{inspectedMeta.role}</span>
                  <span className="text-[#5b5e66]">·</span>
                  <span className="tabular-nums">Coste: {inspectedMeta.cost} Energía</span>
                </div>
              </div>
            </div>

            {allowModelPreview && (
              <div className="mt-3 space-y-2">
                <div className="flex gap-2">
                  <button aria-pressed={preview3d} onClick={() => setPreview3d(!preview3d)} className="rounded border border-white/20 px-2 py-1 text-xs font-bold">{preview3d ? 'Ver SVG' : 'Ver modelo 3D'}</button>
                  {preview3d && <button aria-pressed={previewBlack} onClick={() => setPreviewBlack(!previewBlack)} className="rounded border border-white/20 px-2 py-1 text-xs font-bold">{previewBlack ? 'Ver blanca' : 'Ver negra'}</button>}
                </div>
                {preview3d && <ArmoryModel faction={inspected.faction} type={inspected.type} color={previewBlack ? 'b' : 'w'} />}
              </div>
            )}

            {/* Immersive Lore Bible */}
            <div className="mt-2.5 space-y-1.5 rounded border border-[#2a2d36] bg-[#1a1c22] p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90">
                {inspectedUnitLore.title} · {inspectedUnitLore.codename}
              </div>
              <p className="text-[11px] leading-relaxed text-[#d1d5db]">
                {inspectedUnitLore.lore}
              </p>
              <p className="border-t border-white/10 pt-1.5 text-[10px] leading-snug text-[#9ca3af]">
                <span className="font-bold text-slate-300">Doctrina ({inspectedBible.chapterTitle}):</span>{' '}
                {inspectedBible.militaryDoctrine}
              </p>
            </div>
          </div>

          {/* Technical Ability Spec */}
          {inspectedAbility && (
            <div className="mt-2.5 rounded border border-[#3c3a37] bg-[#1a1d24] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                  {isOp ? (
                    <OverpoweredSurgeIcon className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <CooldownDialIcon className="h-3.5 w-3.5 text-[#a3d160]" />
                  )}
                  <span>{inspectedAbility.name}</span>
                </div>
                <span className="rounded border border-[#3c3a37] bg-[#111317] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#dad8d6]">
                  {inspectedAbility.kind === 'active' ? 'Activa' : 'Pasiva'} · {inspectedAbility.shortTag}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#c3c0ba]">
                {inspectedAbility.description}
              </p>
              <div className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-[#8e929c]">
                {isOp ? 'Versión Overpowered' : 'Versión Táctica'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

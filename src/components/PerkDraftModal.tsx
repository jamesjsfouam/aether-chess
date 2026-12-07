import React from 'react';
import {
  Crown,
  Flame,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import type { PerkScope } from '../data/perksCatalog';
import {
  formatPerkDescription,
  getTotalAlivePieces,
  type RolledPerkChoice,
  type TowerRunState,
} from '../game/perksEngine';

interface PerkDraftModalProps {
  run: TowerRunState;
  choices: RolledPerkChoice[];
  onPickPerk: (choice: RolledPerkChoice) => void;
  onReroll?: () => void;
}

function DraftScopeIcon({ scope }: { scope: PerkScope }) {
  const cls = 'h-6 w-6 text-[#F4F1EA]';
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

export const PerkDraftModal: React.FC<PerkDraftModalProps> = ({
  run,
  choices,
  onPickPerk,
  onReroll,
}) => {
  const totalAlive = getTotalAlivePieces(run.survivingRoster);
  const hasForge = (run.activePerks.forja_de_reliquias ?? 0) > 0;
  const canReroll = hasForge && run.rerollsRemaining > 0 && Boolean(onReroll);
  const floorLabel = String(run.currentFloor).padStart(2, '0');

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0D10]/85 p-6 backdrop-blur-[4px]">
      <div className="w-full max-w-[1040px] rounded-[2px] border border-[#2A2F3A] bg-[#121417] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A2F3A] pb-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#94A3B8] tabular-nums">
              RECOMPENSA POST-COMBATE · ESTRATO {floorLabel} / 08
            </div>
            <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F4F1EA]">
              Selección de Perk · Ejército vivo ({totalAlive}/16 piezas)
            </h3>
          </div>

          {hasForge && onReroll && (
            <button
              type="button"
              disabled={!canReroll}
              onClick={onReroll}
              className="flex items-center gap-2 rounded-[2px] border border-[#C8963E] bg-[#1A1D23] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#C8963E] transition hover:bg-[#C8963E]/10 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Volver a tirar ({run.rerollsRemaining} disponible)
            </button>
          )}
        </div>

        <div
          className={`mt-5 grid grid-cols-1 gap-4 ${
            choices.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'
          }`}
        >
          {choices.map((choice) => {
            const isUnique = choice.perk.stacking === 'unique';
            const ruleBadge = isUnique
              ? 'ÚNICO · SOLO 1 VEZ'
              : `ACUMULABLE · MÁX ×${choice.perk.maxStacks}`;
            const compatBadge =
              choice.perk.scope === 'global'
                ? 'APLICACIÓN GLOBAL'
                : choice.compatibilityLabel;

            return (
              <div
                key={choice.perk.id}
                className="group flex flex-col justify-between rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-5 transition hover:border-[#C8963E]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider tabular-nums ${
                        isUnique
                          ? 'border-[#94A3B8] text-[#F4F1EA]'
                          : 'border-[#C8963E] text-[#C8963E]'
                      }`}
                    >
                      {ruleBadge}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8] tabular-nums">
                      {choice.perk.stacking === 'stackable'
                        ? `ACTUAL ×${choice.currentStacks}`
                        : '1/1'}
                    </span>
                  </div>

                  <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8963E] tabular-nums">
                    {compatBadge}
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#121417]">
                      <DraftScopeIcon scope={choice.perk.scope} />
                    </div>
                    <h4 className="font-display text-lg font-bold leading-snug text-[#F4F1EA]">
                      {choice.perk.name}
                    </h4>
                  </div>

                  <p className="mt-3 text-[13px] leading-relaxed text-[#94A3B8]">
                    {formatPerkDescription(choice.perk, choice.nextStacks)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onPickPerk(choice)}
                  className="mt-5 h-[42px] w-full rounded-[2px] bg-[#C8963E] px-4 text-xs font-bold uppercase tracking-wider text-[#121417] transition hover:brightness-110 cursor-pointer"
                >
                  Equipar bendición
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

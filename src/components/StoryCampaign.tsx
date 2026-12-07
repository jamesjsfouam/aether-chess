import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react';
import { useState } from 'react';
import { STORY_CHAPTERS, STORY_MISSIONS, type StoryMission } from '../engine/campaign';
import { FACTIONS, getPieceDisplayName } from '../engine/factions';

interface Props {
  cleared: number;
  onBack: () => void;
  onStart: (mission: StoryMission) => void;
}

export function StoryCampaign({ cleared, onBack, onStart }: Props) {
  const [selected, setSelected] = useState(Math.min(cleared + 1, STORY_MISSIONS.length));
  const mission = STORY_MISSIONS[selected - 1];
  return (
    <main className="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col justify-center p-4 md:p-8">
      <section className="liquid-glass flex max-h-[85dvh] flex-col overflow-hidden rounded-3xl border border-white/15 text-slate-100">
        <header className="flex flex-wrap items-center gap-4 border-b border-white/10 p-5">
          <button onClick={onBack} className="rounded-lg border border-white/20 p-2" aria-label="Volver al menú"><ArrowLeft size={20} /></button>
          <h1 className="font-display text-2xl font-bold">Campaña narrativa</h1>
          <span className="ml-auto font-mono text-sm tabular-nums text-slate-300">{cleared} / {STORY_MISSIONS.length} misiones</span>
        </header>
        <div className="grid gap-5 overflow-auto p-5 md:grid-cols-[1.25fr_1fr]">
          <div className="space-y-5">
            {STORY_CHAPTERS.map((chapter) => (
              <section key={chapter.faction} aria-label={chapter.title}>
                <p className="text-xs font-semibold text-slate-300">{FACTIONS[chapter.faction].name}</p>
                <h2 className="font-display text-lg font-bold">{chapter.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{chapter.synopsis}</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {STORY_MISSIONS.filter((entry) => entry.faction === chapter.faction).map((entry) => (
                    <button key={entry.id} onClick={() => setSelected(entry.id)} aria-pressed={selected === entry.id}
                      aria-label={`${chapter.title}, misión ${entry.level}: ${entry.title}`}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-black/25 p-2 font-mono text-sm tabular-nums aria-pressed:border-sky-300 aria-pressed:bg-sky-950">
                      {entry.level}
                      {entry.id <= cleared ? <Check size={14} aria-label="Completada" /> : entry.id > cleared + 1 ? <Lock size={14} aria-label="Bloqueada" /> : null}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <article className="self-start rounded-2xl border border-white/15 bg-slate-950/90 p-5">
            <h2 className="font-display text-xl font-bold">{mission.title}</h2>
            <p className="mt-1 text-sm text-slate-300">Comandante rival: {mission.enemy}</p>
            <h3 className="mt-4 text-sm font-bold text-sky-200">{getPieceDisplayName('tactical', mission.faction, mission.unlockedRole)}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{mission.unitLore}</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-200">{mission.briefing}</p>
            <button disabled={mission.id > cleared + 1} onClick={() => onStart(mission)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#81b64c] p-3 text-sm font-bold text-slate-950 disabled:opacity-60">
              {mission.id > cleared + 1 ? 'Completa la misión anterior' : 'Iniciar misión'} <ArrowRight size={17} />
            </button>
          </article>
        </div>
      </section>
    </main>
  );
}

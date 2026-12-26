import { Check, Target, X } from 'lucide-react';
import { getRoomDesignGoals } from '../game/roomDesignGoals';
import type { RoomLayoutState } from '../game/freePlacementTypes';
import type { Language } from '../game/types';

export function RoomDesignGoalsModal({ layout, claimed, lang, canClaim, onClose, onClaim }: {
  layout: RoomLayoutState; claimed: readonly string[]; lang: Language; canClaim: boolean;
  onClose: () => void; onClaim: (id: string, layout: RoomLayoutState) => void;
}) {
  const tr = lang === 'tr';
  const goals = getRoomDesignGoals(layout, claimed);
  const checks = goals.flatMap((goal) => goal.checks);
  const progress = checks.length ? Math.round(checks.filter((check) => check.met).length / checks.length * 100) : 0;
  return <div role="dialog" aria-modal="true" aria-label={tr ? 'Tasarım görevleri' : 'Design goals'}
    className="absolute inset-0 z-[75] flex items-center justify-center bg-[#30251c]/65 p-3">
    <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border-2 border-[#9d876d] bg-[#fffdf8] p-4 text-[#432712] shadow-xl">
      <header className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><Target className="h-5 w-5 text-[#3d7a55]" />{tr ? 'Tasarım görevleri' : 'Design goals'}</h2>
        <button type="button" onClick={onClose} aria-label={tr ? 'Kapat' : 'Close'} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c7b090]"><X className="h-5 w-5" /></button>
      </header>
      <p className="mb-3 text-sm">{tr ? 'İsteğe bağlı görevleri tamamlayıp plan jetonu kazan. Kendi düzenini özgürce oluşturabilirsin.' : 'Complete optional goals to earn blueprint tokens. Design the room your way.'}</p>
      <div className="mb-3 text-xs font-bold text-[#2a5a3c]">
        <p>{tr ? 'Görev ilerlemesi' : 'Goal progress'} · {progress}%</p>
        <progress value={progress} max={100} aria-label={tr ? 'Görev ilerlemesi' : 'Goal progress'} className="h-2 w-full accent-[#3d7a55]" />
      </div>
      <div className="space-y-3">{goals.map((goal) => <article key={goal.id} className="rounded-xl border border-[#d6c4aa] bg-[#f8efdf] p-3">
        <h3 className="font-bold">{goal.title[lang]} · +{goal.reward} {tr ? 'jeton' : 'tokens'}</h3>
        <p className="my-1 text-xs text-[#71573c]">{goal.checks.filter((c) => c.met).length}/{goal.checks.length}</p>
        <ul className="space-y-1">{goal.checks.map((check) => <li key={check.label.en} className="flex items-center gap-2 text-sm">
          <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${check.met ? 'border-[#3d7a55] bg-[#3d7a55] text-white' : 'border-[#ae997d]'}`}>{check.met && <Check className="h-3 w-3" />}</span>{check.label[lang]}
        </li>)}</ul>
        <button type="button" disabled={!goal.complete || goal.claimed || !canClaim} onClick={() => onClaim(goal.id, layout)}
          className="mt-3 min-h-10 rounded-xl bg-[#3d7a55] px-4 text-sm font-bold text-white disabled:opacity-50">
          {goal.claimed ? tr ? 'Ödül alındı' : 'Reward claimed' : tr ? 'Ödülü al' : 'Claim reward'}
        </button>
      </article>)}</div>
    </div>
  </div>;
}

import { Flame, ShieldAlert, Snowflake, X } from 'lucide-react';
import { useEscapeKey } from './ui';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  useEscapeKey(open, onClose);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0b1324] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Snowflake className="h-5 w-5 text-sky-400" />
            <h2 id="rules-modal-title" className="text-lg font-bold text-white">
              How Ices Are Counted
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-slate-300">
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <ShieldAlert className="h-4 w-4" />
              Starter Ice
            </div>
            <p className="mt-1.5 text-slate-300">
              Any player placed in a starting lineup slot who finishes with{' '}
              <span className="font-semibold text-white">0 or negative fantasy points</span> — for
              any reason (injury, bye week, inactive/DNP, empty slot, or negative score).
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-4">
            <div className="flex items-center gap-2 font-semibold text-sky-300">
              <Flame className="h-4 w-4" />
              Bench Ice
            </div>
            <p className="mt-1.5 text-slate-300">
              Any player on the bench who finishes with{' '}
              <span className="font-semibold text-white">0 or negative fantasy points</span>{' '}
              <span className="font-semibold text-white">AND</span> played in that week&apos;s NFL
              game:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-400">
              <li>
                Individual players (QB, RB, WR, TE, K, DL, LB, DB):{' '}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-200">gp ≥ 1</code> AND{' '}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-200">
                  off_snp + def_snp + st_snp ≥ 1
                </code>{' '}
                (any snap counts, including special teams).
              </li>
              <li>
                Team Defenses (DEF):{' '}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-200">gp ≥ 1</code>{' '}
                (Sleeper does not publish snap counts for Team D/ST).
              </li>
              <li>
                Players on bye, inactive, or on IR naturally have 0 snaps and are excluded.
              </li>
            </ul>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Scores come directly from Sleeper&apos;s league matchups endpoint using your league&apos;s
            exact custom scoring rules. Snap &amp; game-played data comes from Sleeper&apos;s weekly
            NFL stats endpoint. Unscored weeks (like an in-progress Week 17 before games finish) are
            automatically skipped.
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

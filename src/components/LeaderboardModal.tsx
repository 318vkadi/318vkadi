import React, { useState } from 'react';
import { X, RefreshCw, Cloud } from 'lucide-react';
import type { LeaderboardEntry } from '../game/types';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  loading: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

const FILTERS = ['ALL', 'T20', 'ODI', 'TEST', 'IPL', 'BBL', 'MINIGAME'] as const;

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  loading,
  onRefresh,
  onClose,
}) => {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');

  const visible = entries
    .filter((e) => filter === 'ALL' || e.format === filter)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#101c15] border border-white/15 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 bg-[#101c15] border-b border-white/10">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-3xl font-extrabold text-[#f6f3ea]">Leaderboard</h2>
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh leaderboard"
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/75 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  filter === f ? 'bg-[#eab826] text-[#111a14]' : 'bg-white/8 text-white/75 hover:bg-white/15'
                }`}
              >
                {f === 'ALL' ? 'All Formats' : f}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl bg-[#0b1510] border border-white/10">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-white/55">
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">Player</th>
                  <th className="py-2.5 px-3 font-semibold">Format</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Score</th>
                  <th className="py-2.5 px-3 font-semibold text-right">SR</th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-white/55">
                      No rankings recorded for this format yet.
                    </td>
                  </tr>
                ) : (
                  visible.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="border-b border-white/5 last:border-b-0 hover:bg-white/5"
                    >
                      <td className="py-2.5 px-3 font-mono-num font-bold text-[#eab826]">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          <span>{row.playerName}</span>
                          {row.source === 'cloud' && (
                            <Cloud className="w-3 h-3 text-[#60a5fa]" aria-label="Cloud synced" />
                          )}
                        </div>
                        <div className="text-[10px] text-white/55">
                          {row.teamCode} · {row.label}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-white/75">{row.format}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-white text-sm">
                        {row.score}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-white/75">
                        {row.strikeRate}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

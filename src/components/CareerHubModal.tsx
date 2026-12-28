import React, { useState } from 'react';
import { X, Trophy, Play, Award, Plus } from 'lucide-react';
import type { CareerState, MatchFormat, Team, TournamentState } from '../game/types';
import { generateKnockoutTournament } from '../game/matchState';
import { getTeamById } from '../game/squads';

interface CareerHubModalProps {
  career: CareerState;
  tournaments: TournamentState[];
  teams: Team[];
  onUpdateName: (name: string) => void;
  onPlayCareerMatch: () => void;
  onCreateTournament: (t: TournamentState) => void;
  onPlayFixture: (tournament: TournamentState, fixtureId: string) => void;
  onClose: () => void;
}

export const CareerHubModal: React.FC<CareerHubModalProps> = ({
  career,
  tournaments,
  teams,
  onUpdateName,
  onPlayCareerMatch,
  onCreateTournament,
  onPlayFixture,
  onClose,
}) => {
  const [tab, setTab] = useState<'CAREER' | 'TOURNAMENTS'>('CAREER');
  const [tName, setTName] = useState('Champions Trophy 2026');
  const [tFormat, setTFormat] = useState<MatchFormat>('T20');
  const [tTeam, setTTeam] = useState(teams[0]?.id ?? 'ind');

  const xpNext =
    career.xp < 400 ? 400 : career.xp < 1100 ? 1100 : career.xp < 2400 ? 2400 : 4500;
  const pct = Math.min(100, Math.round((career.xp / xpNext) * 100));

  const createCup = () => {
    const clean = tName.trim() || 'Custom Cup';
    const pool = teams
      .filter((t) =>
        tFormat === 'IPL' ? t.group === 'IPL' : tFormat === 'BBL' ? t.group === 'BBL' : t.group === 'INTL' || t.group === 'CUSTOM'
      )
      .map((t) => t.id);
    const created = generateKnockoutTournament(
      clean,
      tFormat,
      tFormat === 'ODI' ? 10 : tFormat === 'TEST' ? 15 : 5,
      tTeam,
      pool.length >= 4 ? pool : teams.map((t) => t.id)
    );
    onCreateTournament(created);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#101c15] border border-white/15 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 bg-[#101c15] border-b border-white/10">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-3xl font-extrabold text-[#f6f3ea]">Career &amp; Cups</h2>
            <div className="flex gap-1 bg-black/30 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('CAREER')}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'CAREER' ? 'bg-[#eab826] text-[#111a14]' : 'text-white/75 hover:text-white'
                }`}
              >
                Career Mode
              </button>
              <button
                type="button"
                onClick={() => setTab('TOURNAMENTS')}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'TOURNAMENTS' ? 'bg-[#eab826] text-[#111a14]' : 'text-white/75 hover:text-white'
                }`}
              >
                Tournaments
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close career hub"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {tab === 'CAREER' ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs text-white/60 mb-1">Career Player Name</label>
                  <input
                    type="text"
                    value={career.playerName}
                    maxLength={40}
                    onChange={(e) => onUpdateName(e.target.value)}
                    className="w-full max-w-xs rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2 text-sm text-white font-semibold"
                  />
                  <div className="mt-2 flex items-center gap-2 text-xs text-white/80">
                    <Award className="w-4 h-4 text-[#eab826]" />
                    <strong className="text-[#eab826]">{career.rank}</strong>
                    <span className="font-mono-num text-white/60">
                      {career.xp} / {xpNext} XP
                    </span>
                  </div>
                  <div className="w-full max-w-xs h-2 bg-white/10 rounded-full overflow-hidden mt-1.5">
                    <div className="h-full bg-[#eab826]" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onPlayCareerMatch}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-2xl font-extrabold cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Next Series Match
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Matches', value: career.matchesPlayed },
                  { label: 'Wins', value: career.wins },
                  { label: 'Total Runs', value: career.runs },
                  { label: 'High Score', value: career.highScore },
                  { label: 'Fours', value: career.fours },
                  { label: 'Sixes', value: career.sixes },
                  { label: 'Win Rate', value: career.matchesPlayed ? `${Math.round((career.wins / career.matchesPlayed) * 100)}%` : '0%' },
                  { label: 'Trophies', value: career.trophies.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-[#0b1510] border border-white/10 p-3.5">
                    <div className="text-[11px] text-white/60">{stat.label}</div>
                    <div className="font-display text-3xl font-extrabold text-white font-mono-num mt-0.5">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white/65 mb-2">
                  Trophy Cabinet
                </h3>
                {career.trophies.length === 0 ? (
                  <p className="text-xs text-white/55">Win tournaments and career series to earn trophies.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {career.trophies.map((t) => (
                      <div key={t} className="flex items-center gap-1.5 text-xs font-semibold text-[#eab826] bg-[#eab826]/10 border border-[#eab826]/30 rounded-lg px-3 py-1.5">
                        <Trophy className="w-3.5 h-3.5" />
                        {t}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Create new custom tournament */}
              <div className="rounded-xl bg-[#0b1510] border border-white/10 p-4 flex flex-col gap-3">
                <h3 className="text-sm font-bold text-white">Create Custom Tournament</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    placeholder="Tournament name"
                    className="rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-xs text-white"
                  />
                  <select
                    value={tFormat}
                    onChange={(e) => setTFormat(e.target.value as MatchFormat)}
                    className="rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-xs text-white"
                  >
                    <option value="T20">T20 World Series</option>
                    <option value="ODI">ODI Champions Cup</option>
                    <option value="IPL">IPL Franchise Cup</option>
                    <option value="BBL">BBL Knockout</option>
                    <option value="TEST">Test Championship</option>
                  </select>
                  <select
                    value={tTeam}
                    onChange={(e) => setTTeam(e.target.value)}
                    className="rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-xs text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={createCup}
                  className="self-start flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create Bracket
                </button>
              </div>

              {/* Active / Past Tournaments */}
              {tournaments.length === 0 ? (
                <p className="text-xs text-white/60 text-center py-6">
                  No tournaments created yet. Build a custom cup above to play knockouts.
                </p>
              ) : (
                tournaments.map((trn) => (
                  <div key={trn.id} className="rounded-xl bg-[#0b1510] border border-white/15 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-display text-2xl font-bold text-white leading-none">{trn.name}</h4>
                        <p className="text-xs text-white/60 mt-0.5">
                          {trn.format} · {trn.overs} overs ·{' '}
                          {trn.status === 'completed'
                            ? `Champion: ${getTeamById(trn.championId ?? trn.userTeamId, teams).name}`
                            : 'Active'}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {trn.fixtures.map((fx) => {
                        const a = fx.teamAId === 'TBD' ? 'TBD' : getTeamById(fx.teamAId, teams).shortCode;
                        const b = fx.teamBId === 'TBD' ? 'TBD' : getTeamById(fx.teamBId, teams).shortCode;
                        const canPlay =
                          !fx.winnerId &&
                          fx.teamAId !== 'TBD' &&
                          fx.teamBId !== 'TBD' &&
                          (fx.teamAId === trn.userTeamId || fx.teamBId === trn.userTeamId);
                        return (
                          <div
                            key={fx.id}
                            className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="text-white/50 text-[10px] block">{fx.round}</span>
                              <span className="font-bold text-white">
                                {a} vs {b}
                              </span>
                              {fx.scoreSummary && (
                                <span className="block text-[10px] text-[#34d399]">{fx.scoreSummary}</span>
                              )}
                            </div>
                            {canPlay && (
                              <button
                                type="button"
                                onClick={() => onPlayFixture(trn, fx.id)}
                                className="px-3 py-1 rounded-md bg-[#eab826] text-[#111a14] font-bold cursor-pointer"
                              >
                                Play
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

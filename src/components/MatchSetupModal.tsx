import React, { useState } from 'react';
import { X, Play } from 'lucide-react';
import {
  getFormatDefaults,
  PITCH_LABELS,
  STADIUMS,
  WEATHER_LABELS,
} from '../game/squads';
import type {
  DifficultyLevel,
  LeagueGroup,
  MatchConfig,
  MatchFormat,
  PitchType,
  Team,
  WeatherType,
} from '../game/types';
import { PlayerPortrait } from './PlayerPortrait';

interface MatchSetupModalProps {
  teams: Team[];
  initialConfig: MatchConfig;
  onStart: (config: MatchConfig) => void;
  onClose: () => void;
}

const FORMATS: { id: MatchFormat; label: string; group: LeagueGroup | 'ALL' }[] = [
  { id: 'T20', label: 'T20I', group: 'INTL' },
  { id: 'ODI', label: 'ODI', group: 'INTL' },
  { id: 'TEST', label: 'Test', group: 'INTL' },
  { id: 'IPL', label: 'IPL', group: 'IPL' },
  { id: 'BBL', label: 'BBL', group: 'BBL' },
];

export const MatchSetupModal: React.FC<MatchSetupModalProps> = ({
  teams,
  initialConfig,
  onStart,
  onClose,
}) => {
  const [format, setFormat] = useState<MatchFormat>(initialConfig.format);
  const [overs, setOvers] = useState<number>(initialConfig.overs);
  const [userTeamId, setUserTeamId] = useState<string>(initialConfig.userTeamId);
  const [oppTeamId, setOppTeamId] = useState<string>(initialConfig.oppTeamId);
  const [stadiumId, setStadiumId] = useState<string>(initialConfig.stadiumId);
  const [weather, setWeather] = useState<WeatherType>(initialConfig.weather);
  const [pitch, setPitch] = useState<PitchType>(initialConfig.pitch);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialConfig.difficulty);
  const [userBatsFirst, setUserBatsFirst] = useState<boolean>(initialConfig.userBatsFirst);

  const handleFormatChange = (f: MatchFormat) => {
    setFormat(f);
    setOvers(getFormatDefaults(f).overs);
    const preferredGroup = f === 'IPL' ? 'IPL' : f === 'BBL' ? 'BBL' : 'INTL';
    const matching = teams.filter((t) => t.group === preferredGroup || t.group === 'CUSTOM');
    if (matching.length >= 2) {
      setUserTeamId(matching[0].id);
      setOppTeamId(matching[1].id);
      setStadiumId(matching[0].homeStadiumId);
    }
  };

  const filteredTeams =
    format === 'IPL'
      ? teams.filter((t) => t.group === 'IPL' || t.group === 'CUSTOM')
      : format === 'BBL'
        ? teams.filter((t) => t.group === 'BBL' || t.group === 'CUSTOM')
        : teams;

  const submit = () => {
    const safeOpp = oppTeamId === userTeamId ? (filteredTeams.find((t) => t.id !== userTeamId)?.id ?? oppTeamId) : oppTeamId;
    onStart({
      ...initialConfig,
      mode: 'QUICK',
      format,
      overs,
      wicketsLimit: 10,
      userTeamId,
      oppTeamId: safeOpp,
      stadiumId,
      weather,
      pitch,
      difficulty,
      userBatsFirst,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/78 p-0 sm:p-6">
      <div className="w-full max-w-3xl max-h-[94dvh] sm:max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#101c15] border-t sm:border border-white/15 shadow-2xl pb-safe">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3 bg-[#101c15] border-b border-white/10">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f6f3ea]">Match Setup</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match setup"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Format & Overs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-white/65 mb-2">Format / League</span>
              <div className="flex flex-wrap gap-1.5">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleFormatChange(f.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      format === f.id
                        ? 'bg-[#eab826] text-[#111a14]'
                        : 'bg-white/8 text-white/85 hover:bg-white/15'
                    }`}
                  >
                    {f.label}
                    {f.id === 'IPL'
                      ? ` (${teams.filter((t) => t.group === 'IPL').length})`
                      : f.id === 'BBL'
                        ? ` (${teams.filter((t) => t.group === 'BBL').length})`
                        : ''}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-white/65 mb-2">Overs per Innings</span>
              <div className="flex gap-1.5">
                {[2, 5, 10, 15, 20].map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOvers(o)}
                    className={`px-3 py-2 rounded-lg text-xs font-mono-num font-bold cursor-pointer ${
                      overs === o
                        ? 'bg-[#34d399] text-[#0c1812]'
                        : 'bg-white/8 text-white/85 hover:bg-white/15'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-[#0b1510] border border-white/10 px-3 py-1.5 text-[11px] text-white/70">
            {format === 'TEST'
              ? 'ICC Test Rules: 3 DRS reviews · No Powerplay · Unlimited overs/bowler · 2 bouncers/over · Wider wide lines'
              : `ICC ${format} Rules: ${Math.max(1, Math.round(overs * (format === 'ODI' ? 0.2 : 0.3)))}ov Powerplay · Max ${Math.max(1, Math.ceil(overs / 5))}ov/bowler · 2 DRS · Free Hit carryover`}
          </div>

          {/* Teams */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-white/65 mb-1.5">Your Team</span>
              <select
                value={userTeamId}
                onChange={(e) => setUserTeamId(e.target.value)}
                className="w-full rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#eab826]"
              >
                {filteredTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shortCode}){t.isCustom ? ' · Custom' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-white/65 mb-1.5">Opponent</span>
              <select
                value={oppTeamId}
                onChange={(e) => setOppTeamId(e.target.value)}
                className="w-full rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#eab826]"
              >
                {filteredTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shortCode}){t.isCustom ? ' · Custom' : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Selected Team Top-Order Stars Preview */}
          {(() => {
            const myTeam = filteredTeams.find((t) => t.id === userTeamId) ?? teams.find((t) => t.id === userTeamId);
            if (!myTeam) return null;
            return (
              <div className="rounded-xl bg-[#0b1510] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  {myTeam.shortCode} Top Order
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {myTeam.players.slice(0, 4).map((pl, idx) => (
                    <div key={pl.id} className="flex items-center gap-1.5">
                      <PlayerPortrait
                        face={pl.face}
                        primaryColor={myTeam.primaryColor}
                        accentColor={myTeam.accentColor}
                        headgear={idx < 2 ? 'helmet' : 'none'}
                        size={32}
                      />
                      <span className="text-xs font-semibold text-white">{pl.shortName}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Stadium visual cards */}
          <div>
            <span className="block text-xs font-semibold text-white/65 mb-2">Stadium</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STADIUMS.slice(0, 8).map((st) => {
                const active = st.id === stadiumId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStadiumId(st.id);
                      setWeather(st.defaultWeather);
                      setPitch(st.defaultPitch);
                    }}
                    className={`relative rounded-xl overflow-hidden text-left border h-20 cursor-pointer ${
                      active ? 'border-[#eab826] ring-2 ring-[#eab826]/40' : 'border-white/15 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {st.imageUrl ? (
                      <img
                        src={st.imageUrl}
                        alt={st.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#1b3a28] to-[#0f2116]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-2 flex flex-col justify-end">
                      <span className="text-xs font-bold text-white leading-tight truncate">{st.city}</span>
                      <span className="text-[10px] text-white/75 truncate">{st.boundaryMeters}m boundary</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weather, Pitch, Difficulty, Toss */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-white/65 mb-1.5">Weather</span>
              <select
                value={weather}
                onChange={(e) => setWeather(e.target.value as WeatherType)}
                className="w-full rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2 text-xs text-white"
              >
                {Object.entries(WEATHER_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label} — {v.desc}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-white/65 mb-1.5">Pitch Surface</span>
              <select
                value={pitch}
                onChange={(e) => setPitch(e.target.value as PitchType)}
                className="w-full rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2 text-xs text-white"
              >
                {Object.entries(PITCH_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label} — {v.desc}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="block text-xs font-semibold text-white/65 mb-1.5">Difficulty</span>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Difficulty mode">
                {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((level) => {
                  const active = difficulty === level;
                  const activeClass =
                    level === 'EASY'
                      ? 'bg-[#34d399] text-[#0c1812]'
                      : level === 'MEDIUM'
                        ? 'bg-[#eab826] text-[#111a14]'
                        : 'bg-[#ef4444] text-white';
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                        active ? activeClass : 'bg-white/8 text-white/80 hover:bg-white/15'
                      }`}
                    >
                      {level === 'EASY' ? 'Easy' : level === 'MEDIUM' ? 'Medium' : 'Hard'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUserBatsFirst(true)}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  userBatsFirst ? 'bg-[#f6f3ea] text-[#111a14]' : 'bg-white/10 text-white/80'
                }`}
              >
                Bat First
              </button>
              <button
                type="button"
                onClick={() => setUserBatsFirst(false)}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  !userBatsFirst ? 'bg-[#f6f3ea] text-[#111a14]' : 'bg-white/10 text-white/80'
                }`}
              >
                Bowl First
              </button>
            </div>

            <button
              type="button"
              onClick={submit}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-2xl font-extrabold cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Play Match
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Target, Flame, Shield, Play } from 'lucide-react';
import { PITCH_LABELS, STADIUMS, WEATHER_LABELS } from '../game/squads';
import type { CareerState, MatchConfig, PitchType, WeatherType } from '../game/types';

interface PracticeHubModalProps {
  career: CareerState;
  defaultTeamId: string;
  defaultOppId: string;
  onStart: (config: MatchConfig) => void;
  onClose: () => void;
}

export const PracticeHubModal: React.FC<PracticeHubModalProps> = ({
  career,
  defaultTeamId,
  defaultOppId,
  onStart,
  onClose,
}) => {
  const [weather, setWeather] = useState<WeatherType>('OVERCAST');
  const [pitch, setPitch] = useState<PitchType>('GREEN');
  const [stadiumId, setStadiumId] = useState(STADIUMS[0].id);

  const launch = (
    mode: 'PRACTICE' | 'MINIGAME',
    minigame?: 'TARGET_HIT' | 'SIX_STREAK' | 'YORKER_DEFENSE',
    overs = 3
  ) => {
    onStart({
      mode,
      minigame,
      format: 'T20',
      overs,
      wicketsLimit: minigame === 'SIX_STREAK' ? 1 : minigame === 'YORKER_DEFENSE' ? 1 : 99,
      userTeamId: defaultTeamId,
      oppTeamId: defaultOppId,
      stadiumId,
      weather,
      pitch,
      difficulty: minigame === 'YORKER_DEFENSE' ? 'HARD' : 'MEDIUM',
      userBatsFirst: true,
      playerName: career.playerName,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#101c15] border border-white/15 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-3xl font-extrabold text-[#f6f3ea]">
            Offline Practice Nets &amp; Mini-Games
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close practice hub"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Open Practice Nets */}
          <div className="rounded-xl bg-[#0b1510] border border-white/12 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="font-display text-2xl font-bold text-white leading-none">
                  Open Practice Nets
                </h3>
                <p className="text-xs text-white/65 mt-1">
                  Unlimited wickets · Test swing, spin, and pitch conditions offline
                </p>
              </div>
              <button
                type="button"
                onClick={() => launch('PRACTICE', undefined, 5)}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#34d399] hover:bg-[#4ee3ac] text-[#0c1812] font-bold text-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Enter Nets
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <select
                value={stadiumId}
                onChange={(e) => setStadiumId(e.target.value)}
                className="rounded-lg bg-[#101c15] border border-white/20 px-2.5 py-2 text-white"
              >
                {STADIUMS.slice(0, 6).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.city}
                  </option>
                ))}
              </select>
              <select
                value={weather}
                onChange={(e) => setWeather(e.target.value as WeatherType)}
                className="rounded-lg bg-[#101c15] border border-white/20 px-2.5 py-2 text-white"
              >
                {Object.entries(WEATHER_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                value={pitch}
                onChange={(e) => setPitch(e.target.value as PitchType)}
                className="rounded-lg bg-[#101c15] border border-white/20 px-2.5 py-2 text-white"
              >
                {Object.entries(PITCH_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3 Skill Mini-Games */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'TARGET_HIT' as const,
                title: 'Target Hit',
                desc: 'Score maximum runs in 12 deliveries',
                best: career.minigameBest.TARGET_HIT,
                icon: Target,
                color: '#34d399',
              },
              {
                id: 'SIX_STREAK' as const,
                title: 'Six Streak',
                desc: 'Keep clearing the rope — one wicket ends it',
                best: career.minigameBest.SIX_STREAK,
                icon: Flame,
                color: '#eab826',
              },
              {
                id: 'YORKER_DEFENSE' as const,
                title: 'Yorker Defense',
                desc: 'Survive toe-crushing yorkers & sharp swing',
                best: career.minigameBest.YORKER_DEFENSE,
                icon: Shield,
                color: '#60a5fa',
              },
            ].map((mg) => {
              const Icon = mg.icon;
              return (
                <div
                  key={mg.id}
                  className="rounded-xl bg-[#0b1510] border border-white/12 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <Icon className="w-6 h-6 mb-2" style={{ color: mg.color }} />
                    <h4 className="font-display text-2xl font-bold text-white leading-none">{mg.title}</h4>
                    <p className="text-xs text-white/65 mt-1">{mg.desc}</p>
                    <p className="text-xs font-mono-num text-white/80 mt-2">
                      Best: <strong>{mg.best}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => launch('MINIGAME', mg.id, 2)}
                    className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    Play Drill
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

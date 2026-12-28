import React from 'react';
import {
  Trophy,
  Target,
  Users,
  Shirt,
  BarChart3,
  Play,
  LogIn,
  LogOut,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STADIUMS } from '../game/squads';
import type { DifficultyLevel, Stadium } from '../game/types';
import type { User } from '../firebase';

interface TitleScreenProps {
  selectedStadium: Stadium;
  onSelectStadium: (id: string) => void;
  selectedDifficulty: DifficultyLevel;
  onSelectDifficulty: (d: DifficultyLevel) => void;
  onQuickPlay: () => void;
  onOpenSetup: () => void;
  onOpenCareer: () => void;
  onOpenPractice: () => void;
  onOpenMultiplayer: () => void;
  onOpenSquads: () => void;
  onOpenLeaderboard: () => void;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedStadium,
  onSelectStadium,
  selectedDifficulty,
  onSelectDifficulty,
  onQuickPlay,
  onOpenSetup,
  onOpenCareer,
  onOpenPractice,
  onOpenMultiplayer,
  onOpenSquads,
  onOpenLeaderboard,
  user,
  onSignIn,
  onSignOut,
  muted,
  onToggleMute,
}) => {
  const featuredStadiums = STADIUMS.slice(0, 4);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-3.5 sm:p-6 pt-safe pb-safe overflow-y-auto">
      {/* Full-bleed Illustrated Stadium Backdrop */}
      <div className="absolute inset-0 -z-10 overflow-hidden bg-[#0e1913]">
        {selectedStadium.imageUrl && (
          <img
            src={selectedStadium.imageUrl}
            alt={selectedStadium.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-opacity duration-500"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#07110c]/75 via-[#07110c]/42 to-[#07110c]/88" />
      </div>

      {/* Top minimal utility corner (no website header bar) */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0d1812]/85 text-[#f6f3ea] border border-white/20 hover:bg-[#172a1f] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#eab826]" />
              <span className="max-w-[120px] truncate">{user.displayName || 'Player'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0d1812]/85 text-[#f6f3ea] border border-white/20 hover:bg-[#172a1f] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#eab826]" />
              <span className="sm:hidden">Cloud Sync</span>
              <span className="hidden sm:inline">Sign in for Cloud Sync</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#0d1812]/85 border border-white/20 text-[#f6f3ea] hover:bg-[#172a1f] cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Center-Top Title Emblem & Primary Start Lockup */}
      <div className="flex flex-col items-center text-center max-w-2xl mx-auto my-auto pointer-events-auto">
        <svg
          width="74"
          height="74"
          viewBox="0 0 80 80"
          className="mb-2 drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]"
          aria-hidden="true"
        >
          <circle cx="40" cy="40" r="36" fill="#0d1b13" stroke="#eab826" strokeWidth="3.2" />
          <line x1="28" y1="58" x2="28" y2="24" stroke="#f6f3ea" strokeWidth="4" strokeLinecap="round" />
          <line x1="40" y1="58" x2="40" y2="24" stroke="#f6f3ea" strokeWidth="4" strokeLinecap="round" />
          <line x1="52" y1="58" x2="52" y2="24" stroke="#f6f3ea" strokeWidth="4" strokeLinecap="round" />
          <line x1="25" y1="22" x2="55" y2="22" stroke="#eab826" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="56" cy="52" r="10.5" fill="#b41f27" stroke="#f6f3ea" strokeWidth="2" />
          <path d="M50 45 Q56 52 62 59" stroke="#f6f3ea" strokeWidth="1.5" fill="none" strokeDasharray="2 2" />
        </svg>

        <h1
          className="font-display font-extrabold tracking-tight text-[#f6f3ea] leading-none"
          style={{
            fontSize: 'clamp(3.2rem, 7vw, 5.2rem)',
            textShadow: '0 4px 18px rgba(0,0,0,0.72), 0 1px 0 rgba(0,0,0,0.9)',
          }}
        >
          318
        </h1>

        <p
          className="mt-1.5 text-xs sm:text-base font-medium text-[#f6f3ea]/90"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
        >
          All 10 IPL 2026 · INTL &amp; BBL · Mobile Touch
        </p>

        {/* Difficulty Mode Selector (Easy / Medium / Hard) */}
        <div
          className="mt-5 inline-flex items-center gap-1 p-1 rounded-xl bg-[#0b1510]/90 border border-white/20 shadow-lg"
          role="group"
          aria-label="Difficulty mode"
        >
          {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((level) => {
            const active = selectedDifficulty === level;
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
                onClick={() => onSelectDifficulty(level)}
                className={`px-4 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                  active ? activeClass : 'text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                {level === 'EASY' ? 'Easy' : level === 'MEDIUM' ? 'Medium' : 'Hard'}
              </button>
            );
          })}
        </div>

        {/* Primary CTA Row */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onQuickPlay}
            className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#eab826] hover:bg-[#f2c643] active:scale-[0.98] text-[#111a14] font-display text-2xl font-extrabold tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-transform cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            Quick Match
          </button>
          <button
            type="button"
            onClick={onOpenSetup}
            className="px-5 py-3.5 rounded-xl bg-[#0d1912]/90 hover:bg-[#193022] text-[#f6f3ea] border border-white/25 font-semibold text-sm shadow-[0_6px_18px_rgba(0,0,0,0.4)] cursor-pointer whitespace-nowrap"
          >
            Custom Match Setup
          </button>
        </div>

        {/* Compact Mode Buttons */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2 w-full max-w-3xl">
          <button
            type="button"
            onClick={onOpenCareer}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0d1912]/86 hover:bg-[#182f21] border border-white/15 text-[#f6f3ea] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5 text-[#eab826]" />
            Career &amp; Cups
          </button>
          <button
            type="button"
            onClick={onOpenPractice}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0d1912]/86 hover:bg-[#182f21] border border-white/15 text-[#f6f3ea] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Target className="w-3.5 h-3.5 text-[#34d399]" />
            Practice Nets
          </button>
          <button
            type="button"
            onClick={onOpenMultiplayer}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0d1912]/86 hover:bg-[#182f21] border border-white/15 text-[#f6f3ea] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5 text-[#60a5fa]" />
            Multiplayer
          </button>
          <button
            type="button"
            onClick={onOpenSquads}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0d1912]/86 hover:bg-[#182f21] border border-white/15 text-[#f6f3ea] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Shirt className="w-3.5 h-3.5 text-[#fb923c]" />
            Squads &amp; Creator
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0d1912]/86 hover:bg-[#182f21] border border-white/15 text-[#f6f3ea] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#eab826]" />
            Rankings
          </button>
        </div>
      </div>

      {/* Bottom Stadium Preview Strip + Mobile Touch Hint */}
      <div className="flex flex-col items-center gap-2 mt-3">
        <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto max-w-full pb-1 px-1">
          {featuredStadiums.map((st) => {
            const active = st.id === selectedStadium.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStadium(st.id)}
                className={`relative overflow-hidden rounded-lg w-24 h-12 sm:w-28 sm:h-14 border transition-transform cursor-pointer shrink-0 ${
                  active ? 'border-[#eab826] scale-105 shadow-[0_0_0_2px_rgba(234,184,38,0.4)]' : 'border-white/20 opacity-80 hover:opacity-100'
                }`}
                aria-label={`Select ${st.name}`}
              >
                {st.imageUrl ? (
                  <img
                    src={st.imageUrl}
                    alt={st.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#1b3526]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex items-end p-1.5">
                  <span className="text-[10px] font-semibold text-white truncate">{st.city}</span>
                </div>
              </button>
            );
          })}
        </div>

        <p
          className="text-[11px] sm:text-xs text-[#f6f3ea]/85 tracking-wide text-center"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}
        >
          Swipe the pitch or tap the shot pads · Import &amp; play every team
        </p>
      </div>
    </div>
  );
};

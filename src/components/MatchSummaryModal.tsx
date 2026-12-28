import React from 'react';
import { Play, RotateCcw, Home, Trophy } from 'lucide-react';
import type { InningsState, MatchResultSummary, Team } from '../game/types';
import { formatOvers } from '../game/matchState';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ onResume, onRestart, onTitle }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4">
    <div className="w-full max-w-xs rounded-2xl bg-[#101c15] border border-white/15 p-6 text-center shadow-2xl">
      <h2 className="font-display text-4xl font-extrabold text-[#f6f3ea] mb-5">Paused</h2>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-2xl font-extrabold cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-sm font-semibold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Restart Match
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-white/80 text-sm font-semibold cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Back to Title
        </button>
      </div>
    </div>
  </div>
);

interface InningsBreakModalProps {
  firstInnings: InningsState;
  battingTeam: Team;
  chasingTeam: Team;
  onStartSecond: () => void;
}

export const InningsBreakModal: React.FC<InningsBreakModalProps> = ({
  firstInnings,
  battingTeam,
  chasingTeam,
  onStartSecond,
}) => {
  const target = firstInnings.runs + 1;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#101c15] border border-[#eab826]/40 p-6 text-center shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/60">Innings Break</p>
        <h2 className="font-display text-4xl font-extrabold text-white mt-1">
          {battingTeam.shortCode} {firstInnings.runs}/{firstInnings.wickets}
        </h2>
        <p className="text-xs font-mono-num text-white/75 mt-1">
          {formatOvers(firstInnings.balls)} overs · Extras {firstInnings.extras}
        </p>

        <div className="my-5 rounded-xl bg-[#0b1510] border border-white/10 p-4">
          <p className="text-xs text-white/65">Target for {chasingTeam.name}</p>
          <p className="font-display text-5xl font-extrabold text-[#eab826] font-mono-num leading-tight">
            {target}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartSecond}
          className="w-full py-3 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-2xl font-extrabold cursor-pointer"
        >
          Start 2nd Innings
        </button>
      </div>
    </div>
  );
};

interface MatchSummaryModalProps {
  summary: MatchResultSummary;
  userTeam: Team;
  oppTeam: Team;
  isMinigame?: boolean;
  minigameTitle?: string;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const MatchSummaryModal: React.FC<MatchSummaryModalProps> = ({
  summary,
  userTeam,
  oppTeam,
  isMinigame,
  minigameTitle,
  onPlayAgain,
  onTitle,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4">
    <div className="w-full max-w-md rounded-2xl bg-[#101c15] border border-[#eab826]/45 p-6 text-center shadow-2xl">
      {summary.userWon && <Trophy className="w-10 h-10 text-[#eab826] mx-auto mb-2" />}
      <h2 className="font-display text-4xl font-extrabold text-[#f6f3ea] leading-none">
        {isMinigame
          ? `${minigameTitle ?? 'Drill'} Complete`
          : summary.isTie
            ? 'Match Tied!'
            : summary.userWon
              ? 'Victory!'
              : 'Defeat'}
      </h2>
      <p className="text-sm font-semibold text-[#eab826] mt-1.5">
        {isMinigame ? `Final Score: ${summary.userScore}` : summary.marginText}
      </p>

      <div className="grid grid-cols-2 gap-3 my-5">
        <div className="rounded-xl bg-[#0b1510] border border-white/10 p-3">
          <div className="text-[11px] text-white/60">{userTeam.shortCode}</div>
          <div className="font-display text-3xl font-extrabold text-white font-mono-num">
            {summary.userScore}/{summary.userWickets}
          </div>
          <div className="text-[10px] font-mono-num text-white/60">
            {formatOvers(summary.userBalls)} ov
          </div>
        </div>
        <div className="rounded-xl bg-[#0b1510] border border-white/10 p-3">
          <div className="text-[11px] text-white/60">{oppTeam.shortCode}</div>
          <div className="font-display text-3xl font-extrabold text-white font-mono-num">
            {isMinigame ? '—' : `${summary.oppScore}/${summary.oppWickets}`}
          </div>
          <div className="text-[10px] font-mono-num text-white/60">
            {isMinigame ? 'Drill' : `${formatOvers(summary.oppBalls)} ov`}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs mb-5">
        <div className="rounded-lg bg-white/5 py-2">
          <span className="block text-[10px] text-white/55">Strike Rate</span>
          <strong className="font-mono-num text-white">{summary.strikeRate}</strong>
        </div>
        <div className="rounded-lg bg-white/5 py-2">
          <span className="block text-[10px] text-white/55">4s / 6s</span>
          <strong className="font-mono-num text-white">
            {summary.fours} / {summary.sixes}
          </strong>
        </div>
        <div className="rounded-lg bg-white/5 py-2 px-1 truncate">
          <span className="block text-[10px] text-white/55">POTM</span>
          <strong className="text-white truncate">{summary.playerOfMatch}</strong>
        </div>
      </div>

      <div className="flex gap-2.5">
        <button
          type="button"
          data-start="true"
          onClick={onPlayAgain}
          className="flex-1 py-3 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-2xl font-extrabold cursor-pointer"
        >
          Play Again
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/18 text-white text-sm font-semibold cursor-pointer"
        >
          Title
        </button>
      </div>
    </div>
  </div>
);

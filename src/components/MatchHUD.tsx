import React from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Eye,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Shield,
  Flame,
} from 'lucide-react';
import type {
  BallOutcome,
  DeliveryType,
  InningsState,
  MatchConfig,
  Player,
  ShotType,
  Stadium,
  Team,
} from '../game/types';
import { calcRunRate, formatOvers, getPowerplayInfo } from '../game/matchState';
import { PITCH_LABELS, WEATHER_LABELS } from '../game/squads';
import { PlayerPortrait } from './PlayerPortrait';

interface MatchHUDProps {
  config: MatchConfig;
  innings: InningsState;
  battingTeam: Team;
  bowlingTeam: Team;
  striker: Player;
  nonStriker: Player;
  bowler: Player;
  stadium: Stadium;
  phase: 'READY' | 'RUNUP' | 'FLIGHT' | 'RESULT' | 'TRACKING';
  lastOutcome: BallOutcome | null;
  isUserBowling: boolean;
  muted: boolean;
  minigameScore?: number;
  minigameGoal?: string;
  bowlTarget: { line: number; length: number };
  selectedDeliveryType: DeliveryType;
  onChangeBowlTarget: (target: { line: number; length: number }) => void;
  onSelectDeliveryType: (type: DeliveryType) => void;
  onBowlNow: () => void;
  onShot: (shot: ShotType) => void;
  onOpenDRS: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onSkipToNext?: () => void;
  turnBanner?: string;
}

const DELIVERY_OPTIONS: { type: DeliveryType; label: string }[] = [
  { type: 'STOCK', label: 'Good Length' },
  { type: 'YORKER', label: 'Yorker' },
  { type: 'BOUNCER', label: 'Bouncer' },
  { type: 'INSWINGER', label: 'Inswinger' },
  { type: 'OUTSWINGER', label: 'Outswinger' },
  { type: 'LEG_SPIN', label: 'Leg Spin' },
  { type: 'OFF_SPIN', label: 'Off Spin' },
  { type: 'GOOGLY', label: 'Googly' },
];

export const MatchHUD: React.FC<MatchHUDProps> = ({
  config,
  innings,
  battingTeam,
  bowlingTeam,
  striker,
  nonStriker,
  bowler,
  stadium,
  phase,
  lastOutcome,
  isUserBowling,
  muted,
  minigameScore,
  minigameGoal,
  bowlTarget,
  selectedDeliveryType,
  onChangeBowlTarget,
  onSelectDeliveryType,
  onBowlNow,
  onShot,
  onOpenDRS,
  onPause,
  onToggleMute,
  turnBanner,
}) => {
  const strikerStat = innings.batterStats[striker.id];
  const nonStrikerStat = innings.batterStats[nonStriker.id];
  const bowlerStat = innings.bowlerStats[bowler.id];
  const pp = getPowerplayInfo(innings);
  const reqRuns = innings.target !== null ? Math.max(0, innings.target - innings.runs) : null;
  const ballsLeft = Math.max(0, innings.maxBalls - innings.balls);
  const canDRS =
    Boolean(lastOutcome?.drsAvailable && lastOutcome.drsData) &&
    innings.drsReviewsRemaining > 0 &&
    phase === 'RESULT';

  const mood: 'focused' | 'happy' | 'shocked' =
    phase === 'RESULT' && lastOutcome?.isWicket
      ? 'shocked'
      : phase === 'RESULT' && (lastOutcome?.isBoundarySix || lastOutcome?.isBoundaryFour)
        ? 'happy'
        : 'focused';

  const handleShotTap = (shot: ShotType) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(14);
    }
    onShot(shot);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 pt-safe pb-safe pointer-events-none">
      {/* Top Broadcast Scorebug Corner + Controls */}
      <div className="flex items-start justify-between gap-2">
        {/* Compact Broadcast Scorebug */}
        <div
          className="pointer-events-auto flex items-stretch overflow-hidden rounded-xl bg-[#0b1510]/92 border border-white/15 shadow-[0_8px_22px_rgba(0,0,0,0.48)] max-w-[77vw] sm:max-w-[82vw]"
          data-testid="scorebug"
        >
          {/* Team color spine & total */}
          <div
            className="px-2.5 sm:px-3 py-1.5 flex flex-col justify-center min-w-[78px] sm:min-w-[92px] shrink-0"
            style={{ backgroundColor: battingTeam.primaryColor }}
          >
            <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase text-white/90 whitespace-nowrap">
              <span>{battingTeam.shortCode}</span>
              <span className="opacity-70">· {config.format}</span>
            </div>
            <div
              className="font-display text-2xl sm:text-3xl font-extrabold leading-none text-white font-mono-num"
              data-testid="score-readout"
            >
              {innings.runs}/{innings.wickets}
            </div>
          </div>

          {/* Overs, Rate, Batter & Bowler */}
          <div className="px-2.5 sm:px-3 py-1.5 flex flex-col justify-center gap-0.5 text-[#f6f3ea] min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] sm:text-xs font-mono-num leading-tight">
              <span className="font-bold text-[#eab826] whitespace-nowrap">
                {formatOvers(innings.balls)}/{Math.floor(innings.maxBalls / 6)}
              </span>
              <span className="text-white/40">|</span>
              <span className="text-white/85 whitespace-nowrap">RR {calcRunRate(innings.runs, innings.balls)}</span>
              <span className="hidden sm:inline text-white/40">|</span>
              <span
                className={`text-[10px] font-sans font-extrabold uppercase tracking-wider whitespace-nowrap ${
                  config.difficulty === 'EASY'
                    ? 'text-[#34d399]'
                    : config.difficulty === 'HARD'
                      ? 'text-[#f87171]'
                      : 'text-[#eab826]'
                }`}
              >
                {config.difficulty}
              </span>
              {reqRuns !== null && (
                <>
                  <span className="text-white/40">|</span>
                  <span className="text-[#34d399] font-semibold">
                    Need {reqRuns} ({ballsLeft}b)
                  </span>
                </>
              )}
              {config.mode === 'MINIGAME' && minigameGoal && (
                <>
                  <span className="text-white/40">|</span>
                  <span className="text-[#eab826] font-semibold">
                    {minigameGoal}: {minigameScore ?? 0}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/85">
              <span className="truncate max-w-[140px]">
                <strong className="text-white">{striker.shortName}*</strong>{' '}
                <span className="font-mono-num text-white/75">
                  {strikerStat?.runs ?? 0}({strikerStat?.balls ?? 0})
                </span>
              </span>
              <span className="truncate max-w-[130px] text-white/70">
                {nonStriker.shortName}{' '}
                <span className="font-mono-num">
                  {nonStrikerStat?.runs ?? 0}({nonStrikerStat?.balls ?? 0})
                </span>
              </span>
              <span className="hidden lg:inline truncate max-w-[130px] text-white/75">
                {bowler.shortName}{' '}
                <span className="font-mono-num">
                  {bowlerStat?.wickets ?? 0}-{bowlerStat?.runsConceded ?? 0}
                </span>
              </span>
            </div>

            {/* Recent balls strip + ICC status badges (visible on mobile & desktop) */}
            <div className="flex items-center gap-1 mt-0.5 overflow-x-auto">
              {pp.shortLabel !== 'TEST' && (
                <span
                  className={`text-[9.5px] font-sans font-extrabold uppercase tracking-wider px-1.5 py-px rounded shrink-0 ${
                    pp.active
                      ? 'bg-sky-400/25 text-sky-300 border border-sky-400/40'
                      : pp.phase === 'DEATH'
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                        : 'bg-white/10 text-white/75'
                  }`}
                  title={pp.label}
                  data-testid="powerplay-badge"
                >
                  {pp.shortLabel}
                </span>
              )}
              <span
                className="text-[9.5px] font-sans font-bold uppercase tracking-wider px-1.5 py-px rounded bg-white/10 text-white/80 shrink-0"
                title="DRS Reviews Remaining"
                data-testid="drs-count"
              >
                DRS {innings.drsReviewsRemaining}
              </span>
              {innings.recentBalls.slice(-6).map((tok, i) => (
                <span
                  key={i}
                  className={`text-[10px] font-mono-num font-bold min-w-[18px] text-center rounded px-1 shrink-0 ${
                    tok === 'W'
                      ? 'bg-rose-600 text-white'
                      : tok === '6'
                        ? 'bg-[#eab826] text-[#111a14]'
                        : tok === '4'
                          ? 'bg-emerald-500 text-[#0c1812]'
                          : tok.startsWith('Wd') || tok.includes('Nb')
                            ? 'bg-orange-500/30 text-orange-200'
                            : 'bg-white/10 text-white/85'
                  }`}
                >
                  {tok}
                </span>
              ))}
            </div>
          </div>

          {/* Illustrated Striker Portrait (visible on mobile & desktop) */}
          <div className="flex items-center pr-1.5 sm:pr-2 pl-0.5 shrink-0">
            <PlayerPortrait
              face={striker.face}
              primaryColor={battingTeam.primaryColor}
              accentColor={battingTeam.accentColor}
              headgear="helmet"
              mood={mood}
              size={40}
            />
          </div>
        </div>

        {/* Right utility controls + Weather / Bowler info */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#0b1510]/88 border border-white/15 text-[#f6f3ea] hover:bg-[#192c21] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              tabIndex={-1}
              aria-label="Pause match"
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#0b1510]/88 border border-white/15 text-[#f6f3ea] hover:bg-[#192c21] cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-[#f6f3ea]/85 bg-[#0b1510]/75 px-2.5 py-1 rounded-md border border-white/10">
            <span>{stadium.city}</span>
            <span aria-hidden="true">·</span>
            <span>{WEATHER_LABELS[config.weather]?.label ?? config.weather}</span>
            <span aria-hidden="true">·</span>
            <span>{PITCH_LABELS[config.pitch]?.label ?? config.pitch}</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 bg-[#0b1510]/75 px-2 py-1 rounded-lg border border-white/10">
            <PlayerPortrait
              face={bowler.face}
              primaryColor={bowlingTeam.primaryColor}
              accentColor={bowlingTeam.accentColor}
              headgear="cap"
              size={30}
            />
            <div className="text-right leading-tight">
              <div className="text-[11px] font-semibold text-white">{bowler.shortName}</div>
              <div className="text-[10px] text-white/65">
                {bowler.bowlStyle === 'MEDIUM'
                  ? 'Medium Pace'
                  : bowler.bowlStyle === 'FAST'
                    ? 'Fast Pace'
                    : bowler.bowlStyle.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Turn / Free Hit banner */}
      <div className="flex flex-col items-center gap-1.5">
        {innings.freeHit && (
          <div
            className="mx-auto px-3.5 py-1 rounded-lg bg-orange-500/95 border border-yellow-200/60 text-xs font-extrabold uppercase tracking-widest text-[#111a14] shadow-lg"
            data-testid="free-hit-banner"
          >
            Free Hit — Safe from Bowled / LBW / Caught
          </div>
        )}
        {turnBanner && (
          <div className="mx-auto px-4 py-1.5 rounded-lg bg-[#0b1510]/90 border border-[#eab826]/40 text-xs font-semibold text-[#eab826]">
            {turnBanner}
          </div>
        )}
      </div>

      {/* Commentary + DRS Action Trigger */}
      <div className="flex flex-col items-center gap-2 mb-1">
        {canDRS && (
          <button
            type="button"
            onClick={onOpenDRS}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-xl font-extrabold tracking-wide shadow-[0_8px_22px_rgba(0,0,0,0.5)] cursor-pointer"
          >
            <Eye className="w-5 h-5" />
            Call DRS Review ({innings.drsReviewsRemaining} left)
          </button>
        )}

        {lastOutcome && phase === 'RESULT' && (
          <div className="px-3.5 py-1 rounded-lg bg-[#0b1510]/85 border border-white/12 text-xs sm:text-sm text-[#f6f3ea] max-w-lg text-center">
            {lastOutcome.commentary}
          </div>
        )}

        {/* Mobile-First Touch & Swipe Thumb Dock (no PC key prompts) */}
        {!isUserBowling ? (
          <div className="pointer-events-auto w-full max-w-md sm:max-w-xl pb-safe">
            {phase === 'READY' && !lastOutcome && (
              <p className="text-[11px] font-semibold text-[#f6f3ea]/80 text-center mb-1.5 drop-shadow">
                Swipe pitch or tap a shot pad
              </p>
            )}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => handleShotTap('LEFT')}
                className="min-h-[64px] flex flex-col items-center justify-center rounded-2xl bg-[#0e1b14]/92 active:scale-95 active:bg-[#eab826] active:text-[#111a14] border-2 border-white/25 text-[#f6f3ea] font-bold text-xs cursor-pointer transition-transform shadow-lg"
              >
                <ArrowLeft className="w-5 h-5 mb-0.5" />
                <span>Leg</span>
              </button>
              <button
                type="button"
                onClick={() => handleShotTap('DEFEND')}
                className="min-h-[64px] flex flex-col items-center justify-center rounded-2xl bg-[#0e1b14]/92 active:scale-95 active:bg-[#60a5fa] active:text-[#0c1812] border-2 border-white/25 text-[#f6f3ea] font-bold text-xs cursor-pointer transition-transform shadow-lg"
              >
                <Shield className="w-5 h-5 mb-0.5" />
                <span>Block</span>
              </button>
              <button
                type="button"
                onClick={() => handleShotTap('STRAIGHT')}
                className="min-h-[64px] flex flex-col items-center justify-center rounded-2xl bg-[#185934]/95 active:scale-95 active:bg-[#34d399] active:text-[#0c1812] border-2 border-[#34d399]/70 text-white font-extrabold text-xs cursor-pointer transition-transform shadow-lg"
              >
                <ArrowUp className="w-5 h-5 mb-0.5" />
                <span>Drive</span>
              </button>
              <button
                type="button"
                onClick={() => handleShotTap('LOFT')}
                className="min-h-[64px] flex flex-col items-center justify-center rounded-2xl bg-[#a17311]/95 active:scale-95 active:bg-[#eab826] active:text-[#111a14] border-2 border-[#fde047]/75 text-white font-extrabold text-xs cursor-pointer transition-transform shadow-lg"
              >
                <Flame className="w-5 h-5 mb-0.5" />
                <span>Loft</span>
              </button>
              <button
                type="button"
                onClick={() => handleShotTap('RIGHT')}
                className="min-h-[64px] flex flex-col items-center justify-center rounded-2xl bg-[#0e1b14]/92 active:scale-95 active:bg-[#eab826] active:text-[#111a14] border-2 border-white/25 text-[#f6f3ea] font-bold text-xs cursor-pointer transition-transform shadow-lg"
              >
                <ArrowRight className="w-5 h-5 mb-0.5" />
                <span>Off</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto w-full max-w-2xl pb-safe bg-[#0b1510]/90 border border-white/15 rounded-xl p-2.5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {DELIVERY_OPTIONS.map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => onSelectDeliveryType(opt.type)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      selectedDeliveryType === opt.type
                        ? 'bg-[#eab826] text-[#111a14]'
                        : 'bg-white/10 text-white/85 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={phase !== 'READY'}
                onClick={onBowlNow}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#eab826] disabled:opacity-45 hover:bg-[#f2c643] text-[#111a14] font-display text-lg font-extrabold tracking-wide cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Bowl Ball
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[11px] text-white/80">
              <label className="flex items-center gap-2">
                <span className="w-12">Line</span>
                <input
                  type="range"
                  min={-0.85}
                  max={0.85}
                  step={0.05}
                  value={bowlTarget.line}
                  onChange={(e) => onChangeBowlTarget({ ...bowlTarget, line: Number(e.target.value) })}
                  className="flex-1 accent-[#eab826]"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="w-12">Length</span>
                <input
                  type="range"
                  min={0.08}
                  max={0.85}
                  step={0.05}
                  value={bowlTarget.length}
                  onChange={(e) => onChangeBowlTarget({ ...bowlTarget, length: Number(e.target.value) })}
                  className="flex-1 accent-[#eab826]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

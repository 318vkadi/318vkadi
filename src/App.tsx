import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BUILT_IN_TEAMS,
  getStadiumById,
  getTeamById,
} from './game/squads';
import type {
  ActiveModal,
  BallOutcome,
  CareerState,
  DeliverySpec,
  DeliveryType,
  InningsState,
  LeaderboardEntry,
  MatchConfig,
  MatchResultSummary,
  ScreenMode,
  ShotType,
  Team,
  TournamentState,
} from './game/types';
import { generateDelivery, resolveBallOutcome } from './game/physics';
import {
  advanceTournamentFixture,
  applyBallOutcome,
  buildMatchSummary,
  createInnings,
  getPowerplayInfo,
  updateCareerAfterMatch,
} from './game/matchState';
import { soundEngine } from './game/audio';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
  type User,
} from './firebase';
import {
  deleteCustomTeamFromCloud,
  fetchCloudLeaderboard,
  loadCareerFromCloud,
  loadCustomTeamsFromCloud,
  loadLocalCareer,
  loadLocalCustomTeams,
  loadLocalLeaderboard,
  loadLocalTournaments,
  saveCustomTeamToCloud,
  saveLocalCareer,
  saveLocalCustomTeams,
  saveLocalTournaments,
  submitLeaderboardEntry,
  syncCareerToCloud,
} from './game/storage';
import { CricketCanvas } from './components/CricketCanvas';
import { TitleScreen } from './components/TitleScreen';
import { MatchHUD } from './components/MatchHUD';
import { MatchSetupModal } from './components/MatchSetupModal';
import { DRSModal } from './components/DRSModal';
import { CareerHubModal } from './components/CareerHubModal';
import { PracticeHubModal } from './components/PracticeHubModal';
import { SquadsCreatorModal } from './components/SquadsCreatorModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  InningsBreakModal,
  MatchSummaryModal,
  PauseModal,
} from './components/MatchSummaryModal';

const DEFAULT_CONFIG: MatchConfig = {
  mode: 'QUICK',
  format: 'T20',
  overs: 5,
  wicketsLimit: 10,
  userTeamId: 'ind',
  oppTeamId: 'aus',
  stadiumId: 'mcg',
  weather: 'SUNNY',
  pitch: 'BALANCED',
  difficulty: 'MEDIUM',
  userBatsFirst: true,
  playerName: 'Alex Striker',
};

interface OnlineRoomSnapshot {
  code: string;
  format: MatchConfig['format'];
  overs: number;
  stadiumId: string;
  weather: MatchConfig['weather'];
  pitch: MatchConfig['pitch'];
  phase: 'WAITING' | 'BOWL_SELECT' | 'DELIVERED' | 'INNINGS_BREAK' | 'FINISHED';
  inningsNum: 1 | 2;
  batterIsHost: boolean;
  host: { name: string; teamId: string; connected: boolean };
  guest: { name: string; teamId: string; connected: boolean } | null;
  innings: InningsState | null;
  firstInnings: InningsState | null;
  activeDelivery: DeliverySpec | null;
  lastOutcome: BallOutcome | null;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#0e1913] text-[#f6f3ea] p-6 text-center">
          <h1 className="font-display text-4xl font-extrabold text-[#eab826]">
            Match Interrupted
          </h1>
          <p className="text-sm text-white/75 mt-2 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 px-6 py-2.5 rounded-xl bg-[#eab826] text-[#111a14] font-bold cursor-pointer"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <Game318 />
    </AppErrorBoundary>
  );
}

function Game318() {
  // Core persistence & auth state
  const [user, setUser] = useState<User | null>(null);
  const [customTeams, setCustomTeams] = useState<Team[]>(() => loadLocalCustomTeams());
  const [career, setCareer] = useState<CareerState>(() => loadLocalCareer());
  const [tournaments, setTournaments] = useState<TournamentState[]>(() => loadLocalTournaments());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLocalLeaderboard());
  const [lbLoading, setLbLoading] = useState(false);

  const allTeams = useMemo(() => [...BUILT_IN_TEAMS, ...customTeams], [customTeams]);

  // Navigation & screen state
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [modal, setModal] = useState<ActiveModal>('NONE');
  const [muted, setMuted] = useState(false);

  // Match state
  const [config, setConfig] = useState<MatchConfig>(DEFAULT_CONFIG);
  const [inningsNum, setInningsNum] = useState<1 | 2>(1);
  const [firstInnings, setFirstInnings] = useState<InningsState | null>(null);
  const [innings, setInnings] = useState<InningsState | null>(null);
  const [preOutcomeInnings, setPreOutcomeInnings] = useState<InningsState | null>(null);
  const [summary, setSummary] = useState<MatchResultSummary | null>(null);
  const [activeTournamentRef, setActiveTournamentRef] = useState<{
    tournamentId: string;
    fixtureId: string;
  } | null>(null);

  // Active delivery & animation counters
  const [phase, setPhase] = useState<'READY' | 'RUNUP' | 'FLIGHT' | 'RESULT' | 'TRACKING'>('READY');
  const [delivery, setDelivery] = useState<DeliverySpec | null>(null);
  const [lastOutcome, setLastOutcome] = useState<BallOutcome | null>(null);
  const [lastShotType, setLastShotType] = useState<ShotType>('STRAIGHT');
  const [deliverySeq, setDeliverySeq] = useState(0);
  const [swingSeq, setSwingSeq] = useState(0);
  const [bowlTarget, setBowlTarget] = useState({ line: 0.05, length: 0.35 });
  const [selectedDeliveryType, setSelectedDeliveryType] = useState<DeliveryType>('STOCK');
  const [minigameStreak, setMinigameStreak] = useState(0);

  // WebSocket Online Multiplayer state
  const wsRef = useRef<WebSocket | null>(null);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomSnapshot | null>(null);
  const [onlineRole, setOnlineRole] = useState<'host' | 'guest' | null>(null);
  const [onlineStatus, setOnlineStatus] = useState('Disconnected');
  const [onlineError, setOnlineError] = useState<string | null>(null);

  const timingRef = useRef({
    getDeltaSec: () => null as number | null,
    inWindow: () => false,
    triggerSwing: (_shot: ShotType) => {},
  });

  const stadium = useMemo(() => getStadiumById(config.stadiumId), [config.stadiumId]);
  const userTeam = useMemo(() => getTeamById(config.userTeamId, customTeams), [config.userTeamId, customTeams]);
  const oppTeam = useMemo(() => getTeamById(config.oppTeamId, customTeams), [config.oppTeamId, customTeams]);

  const userIsBatting = useMemo(() => {
    if (config.mode === 'ONLINE' && onlineRoom && onlineRole) {
      return (onlineRole === 'host' && onlineRoom.batterIsHost) ||
        (onlineRole === 'guest' && !onlineRoom.batterIsHost);
    }
    if (config.mode === 'PRACTICE' || config.mode === 'MINIGAME') return true;
    return inningsNum === 1 ? config.userBatsFirst : !config.userBatsFirst;
  }, [config.mode, config.userBatsFirst, inningsNum, onlineRoom, onlineRole]);

  const isUserBowling = !userIsBatting && config.mode !== 'LOCAL_2P';

  const battingTeam = useMemo(() => {
    if (!innings) return userTeam;
    return getTeamById(innings.battingTeamId, customTeams);
  }, [innings, userTeam, customTeams]);

  const bowlingTeam = useMemo(() => {
    if (!innings) return oppTeam;
    return getTeamById(innings.bowlingTeamId, customTeams);
  }, [innings, oppTeam, customTeams]);

  const striker = battingTeam.players[innings?.strikerIndex ?? 0] ?? battingTeam.players[0];
  const nonStriker = battingTeam.players[innings?.nonStrikerIndex ?? 1] ?? battingTeam.players[0];
  const bowler = bowlingTeam.players[innings?.currentBowlerIndex ?? 0] ?? bowlingTeam.players[0];

  const isPaused = modal === 'PAUSE' || modal === 'DRS';

  // Mirror state machine to document.body.dataset.state for testability
  useEffect(() => {
    if (screen === 'TITLE') {
      document.body.dataset.state = 'title';
    } else if (modal === 'PAUSE') {
      document.body.dataset.state = 'paused';
    } else if (modal === 'MATCH_SUMMARY') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, modal]);

  // Firebase boot check + auth listener
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const [cloudCareer, cloudTeams, cloudLb] = await Promise.all([
            loadCareerFromCloud(),
            loadCustomTeamsFromCloud(),
            fetchCloudLeaderboard(),
          ]);
          if (cloudCareer) {
            setCareer((prev) => {
              const merged = cloudCareer.xp >= prev.xp ? cloudCareer : prev;
              saveLocalCareer(merged);
              return merged;
            });
          }
          if (cloudTeams.length > 0) {
            setCustomTeams((prev) => {
              const map = new Map(prev.map((t) => [t.id, t]));
              cloudTeams.forEach((t) => map.set(t.id, t));
              const merged = Array.from(map.values());
              saveLocalCustomTeams(merged);
              return merged;
            });
          }
          if (cloudLb.length > 0) {
            setLeaderboard(() => {
              const local = loadLocalLeaderboard();
              const ids = new Set(cloudLb.map((x) => x.id));
              return [...cloudLb, ...local.filter((x) => !ids.has(x.id))].sort((a, b) => b.score - a.score);
            });
          }
        } catch (err) {
          console.warn('Cloud sync load warning:', err);
        }
      }
    });
    return unsub;
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    setLbLoading(true);
    try {
      const cloud = await fetchCloudLeaderboard();
      const local = loadLocalLeaderboard();
      const ids = new Set(cloud.map((x) => x.id));
      const merged = [...cloud, ...local.filter((x) => !ids.has(x.id))].sort((a, b) => b.score - a.score);
      setLeaderboard(merged);
    } finally {
      setLbLoading(false);
    }
  }, []);

  // Refresh public leaderboard once on mount
  useEffect(() => {
    refreshLeaderboard();
  }, [refreshLeaderboard]);

  const startMatch = useCallback(
    (cfg: MatchConfig, tournamentCtx: { tournamentId: string; fixtureId: string } | null = null) => {
      soundEngine.playUiTap();
      (document.activeElement as HTMLElement | null)?.blur?.();
      setConfig(cfg);
      setActiveTournamentRef(tournamentCtx);
      const batFirstTeam = cfg.userBatsFirst ? getTeamById(cfg.userTeamId, customTeams) : getTeamById(cfg.oppTeamId, customTeams);
      const bowlFirstTeam = cfg.userBatsFirst ? getTeamById(cfg.oppTeamId, customTeams) : getTeamById(cfg.userTeamId, customTeams);
      setFirstInnings(null);
      setInningsNum(1);
      setInnings(createInnings(batFirstTeam, bowlFirstTeam, cfg.overs * 6, null, cfg.format));
      setSummary(null);
      setLastOutcome(null);
      setDelivery(null);
      setMinigameStreak(0);
      setModal('NONE');
      setScreen('PLAYING');
      setPhase('READY');
    },
    [customTeams]
  );

  // ?autostart=1 skips title straight into Quick Match
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStartedRef.current) return;
    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      autoStartedRef.current = true;
      startMatch(DEFAULT_CONFIG);
    }
  }, [startMatch]);

  // Trigger AI delivery runup automatically when user is batting
  const launchDelivery = useCallback(
    (forced?: Partial<Pick<DeliverySpec, 'type' | 'line' | 'length'>>) => {
      if (!innings) return;
      const d = generateDelivery(
        bowler,
        config.weather,
        config.pitch,
        config.difficulty,
        config.format,
        config.minigame === 'YORKER_DEFENSE'
          ? { type: 'YORKER', length: 0.08, line: (Math.random() - 0.5) * 0.35 }
          : forced
      );
      setDelivery(d);
      setLastOutcome(null);
      setPhase('RUNUP');
      setDeliverySeq((n) => n + 1);
    },
    [innings, bowler, config]
  );

  // Transition RUNUP -> FLIGHT automatically after ~680ms
  useEffect(() => {
    if (screen !== 'PLAYING' || modal !== 'NONE' || phase !== 'RUNUP') return;
    const t = window.setTimeout(() => {
      setPhase('FLIGHT');
      soundEngine.playPitchBounce();
    }, 680);
    return () => clearTimeout(t);
  }, [screen, modal, phase]);

  // Automatically start bowler runup whenever ready & AI is bowling
  useEffect(() => {
    if (screen !== 'PLAYING' || modal !== 'NONE' || phase !== 'READY') return;
    if (config.mode === 'ONLINE') return;
    if (isUserBowling) return;
    const t = window.setTimeout(() => launchDelivery(), 720);
    return () => clearTimeout(t);
  }, [screen, modal, phase, isUserBowling, config.mode, launchDelivery]);

  const finishInningsOrMatch = useCallback(
    async (completedInnings: InningsState) => {
      if (config.mode === 'PRACTICE') {
        setInnings(createInnings(battingTeam, bowlingTeam, config.overs * 6, null, config.format));
        setPhase('READY');
        return;
      }

      if (config.mode === 'MINIGAME') {
        const finalRuns = config.minigame === 'SIX_STREAK' ? minigameStreak : completedInnings.runs;
        const sum: MatchResultSummary = {
          winnerTeamId: userTeam.id,
          marginText: 'Drill complete',
          userScore: finalRuns,
          userWickets: completedInnings.wickets,
          userBalls: completedInnings.balls,
          oppScore: 0,
          oppWickets: 0,
          oppBalls: 0,
          userWon: true,
          isTie: false,
          strikeRate: completedInnings.balls ? Math.round((completedInnings.runs / completedInnings.balls) * 100) : 0,
          fours: 0,
          sixes: minigameStreak,
          bestBowlerText: '—',
          playerOfMatch: career.playerName,
        };
        setSummary(sum);
        setModal('MATCH_SUMMARY');

        if (config.minigame) {
          const updated: CareerState = {
            ...career,
            minigameBest: {
              ...career.minigameBest,
              [config.minigame]: Math.max(career.minigameBest[config.minigame], finalRuns),
            },
          };
          setCareer(updated);
          saveLocalCareer(updated);
          syncCareerToCloud(updated).catch(() => {});
          await submitLeaderboardEntry({
            playerName: career.playerName,
            teamCode: userTeam.shortCode,
            format: 'MINIGAME',
            score: finalRuns,
            wickets: 0,
            strikeRate: sum.strikeRate,
            label: config.minigame.replace('_', ' '),
          });
          refreshLeaderboard();
        }
        return;
      }

      if (inningsNum === 1) {
        setFirstInnings(completedInnings);
        setModal('INNINGS_BREAK');
        return;
      }

      if (firstInnings) {
        const sum = buildMatchSummary(firstInnings, completedInnings, config, userTeam, oppTeam);
        setSummary(sum);
        setModal('MATCH_SUMMARY');

        // Advance tournament bracket if active
        let trophy: string | undefined;
        if (activeTournamentRef) {
          setTournaments((prev) => {
            const next = prev.map((trn) => {
              if (trn.id !== activeTournamentRef.tournamentId) return trn;
              const updated = advanceTournamentFixture(
                trn,
                activeTournamentRef.fixtureId,
                sum.winnerTeamId ?? userTeam.id,
                sum.marginText
              );
              if (updated.status === 'completed' && updated.championId === userTeam.id) {
                trophy = `${updated.name} Winner`;
              }
              return updated;
            });
            saveLocalTournaments(next);
            return next;
          });
        }

        const updatedCareer = updateCareerAfterMatch(career, sum, trophy);
        setCareer(updatedCareer);
        saveLocalCareer(updatedCareer);
        syncCareerToCloud(updatedCareer).catch(() => {});

        await submitLeaderboardEntry({
          playerName: career.playerName,
          teamCode: userTeam.shortCode,
          format: config.format,
          score: sum.userScore,
          wickets: sum.oppWickets,
          strikeRate: sum.strikeRate,
          label: `${stadium.city} · ${config.overs} ov`,
        });
        refreshLeaderboard();
      }
    },
    [
      config,
      inningsNum,
      firstInnings,
      battingTeam,
      bowlingTeam,
      userTeam,
      oppTeam,
      minigameStreak,
      career,
      stadium.city,
      activeTournamentRef,
      refreshLeaderboard,
    ]
  );

  const commitOutcome = useCallback(
    (outcome: BallOutcome, shot: ShotType) => {
      if (!innings) return;
      setPreOutcomeInnings(innings);
      setLastOutcome(outcome);
      setLastShotType(shot);

      if (outcome.isWicket) {
        soundEngine.playWicketShatter();
      } else if (outcome.isBoundarySix) {
        soundEngine.playBatCrack('sweet');
        soundEngine.playCrowdRoar(1.0);
      } else if (outcome.isBoundaryFour) {
        soundEngine.playBatCrack('good');
        soundEngine.playCrowdRoar(0.65);
      } else if (outcome.timing === 'EDGE') {
        soundEngine.playBatCrack('edge');
      } else if (outcome.timing !== 'MISS') {
        soundEngine.playBatCrack(shot === 'DEFEND' ? 'soft' : 'good');
      }

      if (config.minigame === 'SIX_STREAK' && outcome.isBoundarySix) {
        setMinigameStreak((s) => s + 1);
      }

      const updated = applyBallOutcome(
        innings,
        outcome,
        battingTeam,
        bowlingTeam,
        config.wicketsLimit
      );
      setInnings(updated);
      setPhase('RESULT');
      setSwingSeq((n) => n + 1);
    },
    [innings, battingTeam, bowlingTeam, config.wicketsLimit, config.minigame]
  );

  const handleShot = useCallback(
    (shot: ShotType) => {
      if (screen !== 'PLAYING' || modal !== 'NONE') return;
      if (phase !== 'FLIGHT' || !delivery || !innings) return;
      if (isUserBowling) return;

      const delta = timingRef.current.getDeltaSec();
      if (delta === null) return;
      timingRef.current.triggerSwing(shot);

      // Online WebSocket server-authoritative shot submission
      if (config.mode === 'ONLINE' && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'match:shot',
            shotType: shot,
            timingDeltaSec: delta,
          })
        );
        return;
      }

      const pp = getPowerplayInfo(innings);
      const outcome = resolveBallOutcome({
        delivery,
        shotType: shot,
        timingDeltaSec: delta,
        batter: striker,
        bowler,
        stadium,
        weather: config.weather,
        pitch: config.pitch,
        format: config.format,
        difficulty: config.difficulty,
        freeHit: innings.freeHit,
        powerplayActive: pp.active,
        bouncersThisOver: innings.bouncersThisOver ?? 0,
      });
      commitOutcome(outcome, shot);
    },
    [screen, modal, phase, delivery, innings, isUserBowling, config, striker, bowler, stadium, commitOutcome]
  );

  const handleBallPassed = useCallback(() => {
    if (!delivery || !innings) return;
    if (config.mode === 'ONLINE' && wsRef.current?.readyState === WebSocket.OPEN) {
      if (userIsBatting) {
        wsRef.current.send(JSON.stringify({ type: 'match:shot', shotType: 'DEFEND', timingDeltaSec: null }));
      }
      return;
    }

    const pp = getPowerplayInfo(innings);
    if (isUserBowling) {
      // AI Batter plays realistic shot against user's delivery
      const shotPool: ShotType[] = ['LEFT', 'STRAIGHT', 'RIGHT', 'LOFT', 'DEFEND'];
      const aiShot = shotPool[Math.floor(Math.random() * shotPool.length)];
      const spread =
        config.difficulty === 'EASY' ? 0.24 : config.difficulty === 'MEDIUM' ? 0.15 : 0.085;
      const aiDelta = Math.random() < 0.12 ? null : (Math.random() - 0.5) * spread * 2;
      const outcome = resolveBallOutcome({
        delivery,
        shotType: aiShot,
        timingDeltaSec: aiDelta,
        batter: striker,
        bowler,
        stadium,
        weather: config.weather,
        pitch: config.pitch,
        format: config.format,
        difficulty: config.difficulty,
        freeHit: innings.freeHit,
        powerplayActive: pp.active,
        bouncersThisOver: innings.bouncersThisOver ?? 0,
      });
      timingRef.current.triggerSwing(aiShot);
      commitOutcome(outcome, aiShot);
    } else {
      const outcome = resolveBallOutcome({
        delivery,
        shotType: 'DEFEND',
        timingDeltaSec: null,
        batter: striker,
        bowler,
        stadium,
        weather: config.weather,
        pitch: config.pitch,
        format: config.format,
        difficulty: config.difficulty,
        freeHit: innings.freeHit,
        powerplayActive: pp.active,
        bouncersThisOver: innings.bouncersThisOver ?? 0,
      });
      commitOutcome(outcome, 'DEFEND');
    }
  }, [delivery, innings, isUserBowling, userIsBatting, config, striker, bowler, stadium, commitOutcome]);

  const handleResultComplete = useCallback(() => {
    if (!innings) return;
    if (modal === 'DRS') return;
    if (innings.isComplete) {
      finishInningsOrMatch(innings);
    } else {
      setDelivery(null);
      setPhase('READY');
    }
  }, [innings, modal, finishInningsOrMatch]);

  const handleBowlNow = useCallback(() => {
    if (phase !== 'READY') return;
    soundEngine.playUiTap();
    if (config.mode === 'ONLINE' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'match:bowl',
          deliveryType: selectedDeliveryType,
          line: bowlTarget.line,
          length: bowlTarget.length,
        })
      );
      return;
    }
    launchDelivery({
      type: selectedDeliveryType,
      line: bowlTarget.line,
      length: bowlTarget.length,
    });
  }, [phase, config.mode, selectedDeliveryType, bowlTarget, launchDelivery]);

  const handleDRSComplete = (finalDecision: 'OUT' | 'NOT_OUT', retained: boolean) => {
    if (lastOutcome && preOutcomeInnings) {
      const revisedOutcome: BallOutcome = {
        ...lastOutcome,
        isWicket: finalDecision === 'OUT',
        dismissal: finalDecision === 'OUT' ? (lastOutcome.dismissal === 'NONE' ? 'LBW' : lastOutcome.dismissal) : 'NONE',
        commentary:
          finalDecision === 'OUT'
            ? 'DRS confirms: OUT!'
            : 'DRS overturns/upholds: NOT OUT!',
        drsAvailable: false,
      };
      const revisedInnings = applyBallOutcome(
        preOutcomeInnings,
        revisedOutcome,
        battingTeam,
        bowlingTeam,
        config.wicketsLimit
      );
      revisedInnings.drsReviewsRemaining = Math.max(
        0,
        preOutcomeInnings.drsReviewsRemaining - (retained ? 0 : 1)
      );
      setLastOutcome(revisedOutcome);
      setInnings(revisedInnings);
    }
    setModal('NONE');
  };

  const handleStartSecondInnings = () => {
    if (config.mode === 'ONLINE' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'match:startSecond' }));
      setModal('NONE');
      return;
    }
    if (!firstInnings) return;
    const secondBatTeam = getTeamById(firstInnings.bowlingTeamId, customTeams);
    const secondBowlTeam = getTeamById(firstInnings.battingTeamId, customTeams);
    setInningsNum(2);
    setInnings(createInnings(secondBatTeam, secondBowlTeam, config.overs * 6, firstInnings.runs + 1, config.format));
    setDelivery(null);
    setLastOutcome(null);
    setModal('NONE');
    setPhase('READY');
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();

      if (k === 'm') {
        setMuted((prev) => {
          soundEngine.setMuted(!prev);
          return !prev;
        });
        return;
      }

      if (screen === 'TITLE' && modal === 'NONE' && (k === 'enter' || k === ' ')) {
        e.preventDefault();
        startMatch(config);
        return;
      }

      if (screen === 'PLAYING' && (k === 'escape' || k === 'p')) {
        if (modal === 'NONE') setModal('PAUSE');
        else if (modal === 'PAUSE') setModal('NONE');
        return;
      }

      if (screen === 'PLAYING' && modal === 'NONE' && !isUserBowling) {
        if (k === 'a' || k === 'arrowleft') handleShot('LEFT');
        else if (k === 'd' || k === 'arrowright') handleShot('RIGHT');
        else if (k === 'w' || k === 'arrowup') handleShot('LOFT');
        else if (k === 's' || k === 'arrowdown') handleShot('DEFEND');
        else if (k === ' ') {
          e.preventDefault();
          handleShot('STRAIGHT');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, modal, isUserBowling, handleShot, startMatch, config]);

  // WebSocket Multiplayer Client Setup
  const ensureSocket = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return wsRef.current;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    setOnlineStatus('Connecting...');
    ws.onopen = () => setOnlineStatus('Connected');
    ws.onclose = () => setOnlineStatus('Disconnected');
    ws.onerror = () => setOnlineError('Unable to reach multiplayer server.');
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'room:error') {
          setOnlineError(msg.message);
          return;
        }
        if (msg.type === 'room:joined') {
          setOnlineRole(msg.role);
          setOnlineRoom(msg.room);
          setOnlineError(null);
          return;
        }
        if (msg.type === 'room:state') {
          const rm = msg.room as OnlineRoomSnapshot;
          setOnlineRoom(rm);
          if (rm.guest && rm.innings && rm.phase !== 'WAITING') {
            setConfig({
              mode: 'ONLINE',
              format: rm.format,
              overs: rm.overs,
              wicketsLimit: 10,
              userTeamId: rm.host.teamId,
              oppTeamId: rm.guest.teamId,
              stadiumId: rm.stadiumId,
              weather: rm.weather,
              pitch: rm.pitch,
              difficulty: 'MEDIUM',
              userBatsFirst: true,
              playerName: rm.host.name,
              player2Name: rm.guest.name,
            });
            setInningsNum(rm.inningsNum);
            setInnings(rm.innings);
            setFirstInnings(rm.firstInnings);
            if (rm.phase === 'INNINGS_BREAK') {
              setScreen('PLAYING');
              setModal('INNINGS_BREAK');
            } else if (rm.phase === 'FINISHED' && rm.firstInnings) {
              setSummary(
                buildMatchSummary(
                  rm.firstInnings,
                  rm.innings,
                  {
                    ...DEFAULT_CONFIG,
                    userTeamId: rm.host.teamId,
                    oppTeamId: rm.guest.teamId,
                  },
                  getTeamById(rm.host.teamId, customTeams),
                  getTeamById(rm.guest.teamId, customTeams)
                )
              );
              setModal('MATCH_SUMMARY');
            } else {
              setScreen('PLAYING');
              setModal('NONE');
              if (rm.phase === 'DELIVERED' && rm.activeDelivery) {
                setDelivery(rm.activeDelivery);
                setPhase('RUNUP');
                setDeliverySeq((n) => n + 1);
              } else if (msg.eventOutcome) {
                setLastOutcome(msg.eventOutcome);
                setPhase('RESULT');
                setSwingSeq((n) => n + 1);
              } else {
                setPhase('READY');
              }
            }
          }
        }
      } catch {
        // ignore bad ws packet
      }
    };
    wsRef.current = ws;
    return ws;
  }, [customTeams]);

  const handleCreateOnlineRoom = (teamId: string, overs: number, name: string) => {
    setOnlineError(null);
    const ws = ensureSocket();
    const send = () =>
      ws.send(
        JSON.stringify({
          type: 'room:create',
          name,
          teamId,
          overs,
          format: 'T20',
          stadiumId: config.stadiumId,
          weather: config.weather,
          pitch: config.pitch,
        })
      );
    if (ws.readyState === WebSocket.OPEN) send();
    else ws.addEventListener('open', send, { once: true });
  };

  const handleJoinOnlineRoom = (code: string, teamId: string, name: string) => {
    setOnlineError(null);
    const ws = ensureSocket();
    const send = () => ws.send(JSON.stringify({ type: 'room:join', code, teamId, name }));
    if (ws.readyState === WebSocket.OPEN) send();
    else ws.addEventListener('open', send, { once: true });
  };

  const handleLeaveOnlineRoom = () => {
    wsRef.current?.close();
    wsRef.current = null;
    setOnlineRoom(null);
    setOnlineRole(null);
    setOnlineStatus('Disconnected');
  };

  const targetDurationMs = delivery
    ? Math.max(880, Math.min(1680, (142 / delivery.speedKmh) * 1180))
    : 1180;

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#0e1913] touch-none">
      {/* Isolated full-viewport 2D Stick Cricket Canvas (only mounted while playing so title panorama stays crisp & fast) */}
      {screen === 'PLAYING' && (
        <CricketCanvas
          phase={phase}
          delivery={delivery}
          outcome={lastOutcome}
          stadium={stadium}
          weather={config.weather}
          pitch={config.pitch}
          battingTeam={battingTeam}
          bowlingTeam={bowlingTeam}
          striker={striker}
          bowler={bowler}
          lastShotType={lastShotType}
          isUserBowling={isUserBowling}
          bowlTarget={bowlTarget}
          deliverySeq={deliverySeq}
          swingSeq={swingSeq}
          targetDurationMs={targetDurationMs}
          onBallPassed={handleBallPassed}
          onResultComplete={handleResultComplete}
          onSwipeShot={handleShot}
          timingRef={timingRef}
          isPaused={isPaused}
        />
      )}

      {/* Title Screen Shell */}
      {screen === 'TITLE' && modal === 'NONE' && (
        <TitleScreen
          selectedStadium={stadium}
          onSelectStadium={(id) => {
            const st = getStadiumById(id);
            setConfig((c) => ({ ...c, stadiumId: st.id, weather: st.defaultWeather, pitch: st.defaultPitch }));
          }}
          selectedDifficulty={config.difficulty}
          onSelectDifficulty={(d) => setConfig((c) => ({ ...c, difficulty: d }))}
          onQuickPlay={() => startMatch({ ...config, mode: 'QUICK' })}
          onOpenSetup={() => setModal('MATCH_SETUP')}
          onOpenCareer={() => setModal('CAREER_HUB')}
          onOpenPractice={() => setModal('PRACTICE_HUB')}
          onOpenMultiplayer={() => setModal('MULTIPLAYER')}
          onOpenSquads={() => setModal('SQUADS_CREATOR')}
          onOpenLeaderboard={() => {
            setModal('LEADERBOARD');
            refreshLeaderboard();
          }}
          user={user}
          onSignIn={() => signInWithGoogle()}
          onSignOut={() => signOutUser()}
          muted={muted}
          onToggleMute={() => {
            setMuted((m) => {
              soundEngine.setMuted(!m);
              return !m;
            });
          }}
        />
      )}

      {/* Live Broadcast Match HUD */}
      {screen === 'PLAYING' && innings && (
        <MatchHUD
          config={config}
          innings={innings}
          battingTeam={battingTeam}
          bowlingTeam={bowlingTeam}
          striker={striker}
          nonStriker={nonStriker}
          bowler={bowler}
          stadium={stadium}
          phase={phase}
          lastOutcome={lastOutcome}
          isUserBowling={isUserBowling}
          muted={muted}
          minigameScore={config.minigame === 'SIX_STREAK' ? minigameStreak : innings.runs}
          minigameGoal={config.minigame === 'SIX_STREAK' ? 'Streak' : config.minigame ? 'Score' : undefined}
          bowlTarget={bowlTarget}
          selectedDeliveryType={selectedDeliveryType}
          onChangeBowlTarget={setBowlTarget}
          onSelectDeliveryType={setSelectedDeliveryType}
          onBowlNow={handleBowlNow}
          onShot={handleShot}
          onOpenDRS={() => setModal('DRS')}
          onPause={() => setModal('PAUSE')}
          onToggleMute={() => {
            setMuted((m) => {
              soundEngine.setMuted(!m);
              return !m;
            });
          }}
          turnBanner={
            config.mode === 'ONLINE'
              ? isUserBowling
                ? 'Your turn to bowl'
                : phase === 'READY'
                  ? 'Waiting for opponent to bowl...'
                  : 'Your turn to bat!'
              : config.mode === 'LOCAL_2P'
                ? inningsNum === 1
                  ? `${config.playerName} Batting`
                  : `${config.player2Name ?? 'Player 2'} Chasing`
                : undefined
          }
        />
      )}

      {/* Modals */}
      {modal === 'MATCH_SETUP' && (
        <MatchSetupModal
          teams={allTeams}
          initialConfig={config}
          onStart={(cfg) => startMatch(cfg)}
          onClose={() => setModal('NONE')}
        />
      )}

      {modal === 'CAREER_HUB' && (
        <CareerHubModal
          career={career}
          tournaments={tournaments}
          teams={allTeams}
          onUpdateName={(name) => {
            const next = { ...career, playerName: name };
            setCareer(next);
            saveLocalCareer(next);
          }}
          onPlayCareerMatch={() =>
            startMatch({
              ...config,
              mode: 'CAREER',
              format: 'T20',
              overs: 5,
              playerName: career.playerName,
            })
          }
          onCreateTournament={(t) => {
            const next = [t, ...tournaments];
            setTournaments(next);
            saveLocalTournaments(next);
          }}
          onPlayFixture={(trn, fxId) => {
            const fx = trn.fixtures.find((f) => f.id === fxId);
            if (!fx) return;
            const opp = fx.teamAId === trn.userTeamId ? fx.teamBId : fx.teamAId;
            startMatch(
              {
                ...config,
                mode: 'TOURNAMENT',
                format: trn.format,
                overs: trn.overs,
                userTeamId: trn.userTeamId,
                oppTeamId: opp,
                playerName: career.playerName,
              },
              { tournamentId: trn.id, fixtureId: fx.id }
            );
          }}
          onClose={() => setModal('NONE')}
        />
      )}

      {modal === 'PRACTICE_HUB' && (
        <PracticeHubModal
          career={career}
          defaultTeamId={config.userTeamId}
          defaultOppId={config.oppTeamId}
          onStart={(cfg) => startMatch(cfg)}
          onClose={() => setModal('NONE')}
        />
      )}

      {modal === 'SQUADS_CREATOR' && (
        <SquadsCreatorModal
          teams={allTeams}
          onSaveCustomTeam={(team) => {
            const next = [team, ...customTeams];
            setCustomTeams(next);
            saveLocalCustomTeams(next);
            saveCustomTeamToCloud(team).catch(() => {});
          }}
          onImportTeams={(imported) => {
            const next = [...imported, ...customTeams];
            setCustomTeams(next);
            saveLocalCustomTeams(next);
            imported.forEach((t) => saveCustomTeamToCloud(t).catch(() => {}));
          }}
          onDeleteCustomTeam={(id) => {
            const next = customTeams.filter((t) => t.id !== id);
            setCustomTeams(next);
            saveLocalCustomTeams(next);
            deleteCustomTeamFromCloud(id).catch(() => {});
          }}
          onClose={() => setModal('NONE')}
        />
      )}

      {modal === 'MULTIPLAYER' && (
        <MultiplayerModal
          teams={allTeams}
          playerName={career.playerName}
          onStartLocal2P={(cfg) => startMatch(cfg)}
          onlineRoomCode={onlineRoom?.code ?? null}
          onlineRole={onlineRole}
          onlineStatus={onlineStatus}
          onlineError={onlineError}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onLeaveOnlineRoom={handleLeaveOnlineRoom}
          onClose={() => setModal('NONE')}
        />
      )}

      {modal === 'LEADERBOARD' && (
        <LeaderboardModal
          entries={leaderboard}
          loading={lbLoading}
          onRefresh={refreshLeaderboard}
          onClose={() => setModal('NONE')}
        />
      )}

      {modal === 'DRS' && lastOutcome?.drsData && (
        <DRSModal
          review={lastOutcome.drsData}
          onComplete={handleDRSComplete}
        />
      )}

      {modal === 'PAUSE' && (
        <PauseModal
          onResume={() => setModal('NONE')}
          onRestart={() => startMatch(config, activeTournamentRef)}
          onTitle={() => {
            setModal('NONE');
            setScreen('TITLE');
            setPhase('READY');
          }}
        />
      )}

      {modal === 'INNINGS_BREAK' && firstInnings && (
        <InningsBreakModal
          firstInnings={firstInnings}
          battingTeam={getTeamById(firstInnings.battingTeamId, customTeams)}
          chasingTeam={getTeamById(firstInnings.bowlingTeamId, customTeams)}
          onStartSecond={handleStartSecondInnings}
        />
      )}

      {modal === 'MATCH_SUMMARY' && summary && (
        <MatchSummaryModal
          summary={summary}
          userTeam={userTeam}
          oppTeam={oppTeam}
          isMinigame={config.mode === 'MINIGAME'}
          minigameTitle={config.minigame?.replace('_', ' ')}
          onPlayAgain={() => startMatch(config, activeTournamentRef)}
          onTitle={() => {
            setModal('NONE');
            setScreen('TITLE');
            setPhase('READY');
          }}
        />
      )}
    </div>
  );
}

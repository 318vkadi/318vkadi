import type {
  BallOutcome,
  CareerState,
  InningsState,
  MatchConfig,
  MatchFormat,
  MatchResultSummary,
  Team,
  TournamentFixture,
  TournamentState,
} from './types';

export function formatOvers(balls: number): string {
  const completedOvers = Math.floor(balls / 6);
  const remBalls = balls % 6;
  return `${completedOvers}.${remBalls}`;
}

export function calcRunRate(runs: number, balls: number): string {
  if (balls <= 0) return '0.00';
  return ((runs / balls) * 6).toFixed(2);
}

export function calcStrikeRate(runs: number, balls: number): number {
  if (balls <= 0) return 0;
  return Math.round((runs / balls) * 100);
}

export interface PowerplayInfo {
  active: boolean;
  phase: 'POWERPLAY' | 'MIDDLE' | 'DEATH' | 'TEST';
  maxFieldersOutside: number;
  label: string;
  shortLabel: string;
}

export function getPowerplayInfo(innings: InningsState): PowerplayInfo {
  const format = innings.format ?? 'T20';
  if (format === 'TEST') {
    return {
      active: false,
      phase: 'TEST',
      maxFieldersOutside: 9,
      label: 'Test Field',
      shortLabel: 'TEST',
    };
  }
  const totalOvers = Math.max(1, Math.floor(innings.maxBalls / 6));
  const completedOvers = Math.floor(innings.balls / 6);
  const ppOvers =
    innings.powerplayOvers ??
    Math.max(1, Math.round(totalOvers * (format === 'ODI' ? 0.2 : 0.3)));

  if (completedOvers < ppOvers) {
    return {
      active: true,
      phase: 'POWERPLAY',
      maxFieldersOutside: 2,
      label: `Powerplay (2 out)`,
      shortLabel: 'PP',
    };
  }

  const deathStart =
    format === 'ODI'
      ? Math.max(ppOvers, Math.floor(totalOvers * 0.8))
      : Math.max(ppOvers, Math.floor(totalOvers * 0.75));
  if (completedOvers >= deathStart) {
    return {
      active: false,
      phase: 'DEATH',
      maxFieldersOutside: 5,
      label: 'Death Overs (5 out)',
      shortLabel: 'DEATH',
    };
  }

  const middleOut = format === 'ODI' ? 4 : 5;
  return {
    active: false,
    phase: 'MIDDLE',
    maxFieldersOutside: middleOut,
    label: `Middle Overs (${middleOut} out)`,
    shortLabel: 'MID',
  };
}

export function getMaxBowlerBalls(innings: InningsState): number {
  const format = innings.format ?? 'T20';
  if (format === 'TEST') return Infinity;
  const totalOvers = Math.max(1, Math.floor(innings.maxBalls / 6));
  return Math.max(1, Math.ceil(totalOvers / 5)) * 6;
}

export function createInnings(
  battingTeam: Team,
  bowlingTeam: Team,
  maxBalls: number,
  target: number | null = null,
  format: MatchFormat = 'T20'
): InningsState {
  const bowlerIndex = findNextBowlerIndex(bowlingTeam, -1);
  const batterStats: InningsState['batterStats'] = {};
  const bowlerStats: InningsState['bowlerStats'] = {};

  battingTeam.players.forEach((p) => {
    batterStats[p.id] = {
      playerId: p.id,
      name: p.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: 'not out',
    };
  });

  bowlingTeam.players.forEach((p) => {
    bowlerStats[p.id] = {
      playerId: p.id,
      name: p.name,
      balls: 0,
      runsConceded: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0,
      maidens: 0,
    };
  });

  const totalOvers = Math.max(1, Math.floor(maxBalls / 6));
  const powerplayOvers =
    format === 'TEST'
      ? 0
      : Math.max(1, Math.round(totalOvers * (format === 'ODI' ? 0.2 : 0.3)));
  const drsLimit = format === 'TEST' ? 3 : 2;

  return {
    battingTeamId: battingTeam.id,
    bowlingTeamId: bowlingTeam.id,
    format,
    powerplayOvers,
    bouncersThisOver: 0,
    currentOverRuns: 0,
    drsLimit,
    runs: 0,
    wickets: 0,
    balls: 0,
    maxBalls,
    extras: 0,
    target,
    strikerIndex: 0,
    nonStrikerIndex: 1,
    nextBatterIndex: Math.min(2, battingTeam.players.length - 1),
    currentBowlerIndex: bowlerIndex,
    recentBalls: [],
    batterStats,
    bowlerStats,
    drsReviewsRemaining: drsLimit,
    freeHit: false,
    isComplete: false,
  };
}

export function findNextBowlerIndex(
  bowlingTeam: Team,
  prevIndex: number,
  bowlerStats?: InningsState['bowlerStats'],
  maxBallsPerBowler: number = Infinity
): number {
  const isAvailable = (idx: number) => {
    if (idx === prevIndex) return false;
    if (!Number.isFinite(maxBallsPerBowler) || !bowlerStats) return true;
    const p = bowlingTeam.players[idx];
    return (bowlerStats[p.id]?.balls ?? 0) < maxBallsPerBowler;
  };

  const preferred: number[] = [];
  bowlingTeam.players.forEach((p, idx) => {
    if (p.role === 'BOWL' || p.role === 'ALL') preferred.push(idx);
  });

  const nextPreferred =
    preferred.find((idx) => idx > prevIndex && isAvailable(idx)) ??
    preferred.find((idx) => isAvailable(idx));
  if (nextPreferred !== undefined) return nextPreferred;

  // Fallback to any player under the quota (ICC rule when specialist attack bowled out)
  const anyEligible = bowlingTeam.players.findIndex((_, idx) => isAvailable(idx));
  if (anyEligible !== -1) return anyEligible;

  // Final fallback if overs > total players * quota (e.g. tiny custom squad)
  const nextDiff = preferred.find((idx) => idx !== prevIndex);
  if (nextDiff !== undefined) return nextDiff;
  return bowlingTeam.players.length > 1 ? (prevIndex + 1) % bowlingTeam.players.length : 0;
}

export function applyBallOutcome(
  innings: InningsState,
  outcome: BallOutcome,
  battingTeam: Team,
  bowlingTeam: Team,
  wicketsLimit: number
): InningsState {
  const next: InningsState = {
    ...innings,
    batterStats: { ...innings.batterStats },
    bowlerStats: { ...innings.bowlerStats },
    recentBalls: [...innings.recentBalls],
  };

  const striker = battingTeam.players[next.strikerIndex];
  const bowler = bowlingTeam.players[next.currentBowlerIndex];
  const bStat = { ...next.batterStats[striker.id] };
  const boStat = { ...next.bowlerStats[bowler.id] };

  const isWide = outcome.extraType === 'WIDE';
  const isNoBall = outcome.extraType === 'NO_BALL';
  const isBye = outcome.extraType === 'BYE';
  const isLegBye = outcome.extraType === 'LEG_BYE';
  const isByeLike = isBye || isLegBye;
  const isLegal = !isWide && !isNoBall;

  next.runs += outcome.runs + outcome.extras;
  next.extras += outcome.extras;

  if (!isWide) {
    // ICC Law: No-Balls DO count as balls faced by batter; Byes/Leg-Byes do NOT credit batter runs
    bStat.balls += 1;
    if (!isByeLike) {
      bStat.runs += outcome.runs;
      if (outcome.isBoundaryFour) bStat.fours += 1;
      if (outcome.isBoundarySix) bStat.sixes += 1;
    }
  }

  // ICC Law 23: Byes and Leg-Byes are NOT charged to bowler runs conceded or maiden calculation
  const bowlerChargedRuns = isByeLike ? 0 : outcome.runs + outcome.extras;
  boStat.runsConceded += bowlerChargedRuns;
  next.currentOverRuns = (innings.currentOverRuns ?? 0) + bowlerChargedRuns;

  if (isWide) boStat.wides += 1;
  if (isNoBall) boStat.noBalls += 1;
  if (outcome.isBouncer) {
    next.bouncersThisOver = (innings.bouncersThisOver ?? 0) + 1;
  }
  if (isLegal) {
    boStat.balls += 1;
    next.balls += 1;
  }

  let token = String(outcome.runs);
  if (isWide) token = outcome.extras > 1 ? `Wd+${outcome.extras - 1}` : 'Wd';
  else if (isNoBall) token = outcome.runs > 0 ? `${outcome.runs}Nb` : 'Nb';
  else if (isBye) token = `${outcome.extras}b`;
  else if (isLegBye) token = `${outcome.extras}lb`;
  else if (outcome.isWicket) token = 'W';
  next.recentBalls.push(token);
  if (next.recentBalls.length > 12) next.recentBalls.shift();

  // ICC Free Hit rule: carries over if the Free Hit delivery is a Wide or another No-Ball
  next.freeHit = isNoBall || (innings.freeHit && isWide);

  const canBeDismissed =
    outcome.isWicket &&
    (outcome.dismissal === 'RUN_OUT' || (!isNoBall && !isWide && !isByeLike && !innings.freeHit));

  if (canBeDismissed) {
    next.wickets += 1;
    if (outcome.dismissal !== 'RUN_OUT') {
      boStat.wickets += 1;
    }
    bStat.isOut = true;
    bStat.dismissalText =
      outcome.dismissal === 'BOWLED'
        ? `b ${bowler.shortName}`
        : outcome.dismissal === 'LBW'
          ? `lbw b ${bowler.shortName}`
          : outcome.dismissal === 'CAUGHT'
            ? `c ${outcome.caughtBy ?? 'sub'} b ${bowler.shortName}`
            : outcome.dismissal === 'RUN_OUT'
              ? 'run out'
              : `out b ${bowler.shortName}`;

    if (next.wickets < wicketsLimit && next.nextBatterIndex < battingTeam.players.length) {
      next.strikerIndex = next.nextBatterIndex;
      next.nextBatterIndex += 1;
    }
  } else {
    const runsCrossed = isByeLike ? outcome.extras : outcome.runs;
    if (runsCrossed % 2 === 1) {
      const tmp = next.strikerIndex;
      next.strikerIndex = next.nonStrikerIndex;
      next.nonStrikerIndex = tmp;
    }
  }

  // End of over: award maiden if 0 bowler-charged runs, reset bouncer counter, swap strike, rotate bowler within ICC over quota
  if (isLegal && next.balls % 6 === 0) {
    if ((next.currentOverRuns ?? 0) === 0) {
      boStat.maidens = (boStat.maidens ?? 0) + 1;
    }
    next.currentOverRuns = 0;
    next.bouncersThisOver = 0;
  }

  next.batterStats[striker.id] = bStat;
  next.bowlerStats[bowler.id] = boStat;

  if (isLegal && next.balls % 6 === 0 && next.balls < next.maxBalls && next.wickets < wicketsLimit) {
    const tmp = next.strikerIndex;
    next.strikerIndex = next.nonStrikerIndex;
    next.nonStrikerIndex = tmp;
    const maxBallsPerBowler = getMaxBowlerBalls(next);
    next.currentBowlerIndex = findNextBowlerIndex(
      bowlingTeam,
      next.currentBowlerIndex,
      next.bowlerStats,
      maxBallsPerBowler
    );
  }

  // Check innings completion
  const chased = next.target !== null && next.runs >= next.target;
  const allOut = next.wickets >= wicketsLimit;
  const oversDone = next.balls >= next.maxBalls;
  if (chased || allOut || oversDone) {
    next.isComplete = true;
  }

  return next;
}

export function buildMatchSummary(
  first: InningsState,
  second: InningsState,
  config: MatchConfig,
  userTeam: Team,
  oppTeam: Team
): MatchResultSummary {
  const userInnings = config.userBatsFirst ? first : second;
  const oppInnings = config.userBatsFirst ? second : first;
  const userWon = userInnings.runs > oppInnings.runs;
  const isTie = userInnings.runs === oppInnings.runs;

  let marginText =
    config.format === 'TEST' ? 'Match Drawn' : 'Match Tied — Super Over!';
  let winnerTeamId: string | null = null;

  if (!isTie) {
    if (second.runs > first.runs) {
      const wktsLeft = Math.max(1, config.wicketsLimit - second.wickets);
      winnerTeamId = second.battingTeamId;
      marginText = `${winnerTeamId === userTeam.id ? userTeam.shortCode : oppTeam.shortCode} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
    } else {
      const runMargin = first.runs - second.runs;
      winnerTeamId = first.battingTeamId;
      marginText = `${winnerTeamId === userTeam.id ? userTeam.shortCode : oppTeam.shortCode} won by ${runMargin} run${runMargin === 1 ? '' : 's'}`;
    }
  }

  let fours = 0;
  let sixes = 0;
  let topBatter = { name: userTeam.players[0].shortName, runs: -1 };
  Object.values(userInnings.batterStats).forEach((s) => {
    fours += s.fours;
    sixes += s.sixes;
    if (s.runs > topBatter.runs) topBatter = { name: s.name, runs: s.runs };
  });

  let bestBowler = { name: userTeam.players[0].name, wickets: -1, runs: 999 };
  Object.values(oppInnings.bowlerStats).forEach((s) => {
    if (s.wickets > bestBowler.wickets || (s.wickets === bestBowler.wickets && s.runsConceded < bestBowler.runs)) {
      bestBowler = { name: s.name, wickets: s.wickets, runs: s.runsConceded };
    }
  });

  return {
    winnerTeamId,
    marginText,
    userScore: userInnings.runs,
    userWickets: userInnings.wickets,
    userBalls: userInnings.balls,
    oppScore: oppInnings.runs,
    oppWickets: oppInnings.wickets,
    oppBalls: oppInnings.balls,
    userWon,
    isTie,
    strikeRate: calcStrikeRate(userInnings.runs, userInnings.balls),
    fours,
    sixes,
    bestBowlerText: `${bestBowler.name} ${Math.max(0, bestBowler.wickets)}/${bestBowler.runs === 999 ? 0 : bestBowler.runs}`,
    playerOfMatch: userWon || isTie ? topBatter.name : oppTeam.players[0].name,
  };
}

export function getCareerRank(xp: number): CareerState['rank'] {
  if (xp >= 4500) return 'World Legend';
  if (xp >= 2400) return 'International';
  if (xp >= 1100) return 'Domestic Star';
  if (xp >= 400) return 'Club Pro';
  return 'Rookie';
}

export function updateCareerAfterMatch(
  career: CareerState,
  summary: MatchResultSummary,
  trophyName?: string
): CareerState {
  const xpGain =
    80 +
    summary.userScore * 2 +
    summary.sixes * 15 +
    (summary.userWon ? 160 : summary.isTie ? 60 : 20);
  const newXp = career.xp + xpGain;
  const trophies =
    trophyName && !career.trophies.includes(trophyName)
      ? [...career.trophies, trophyName]
      : career.trophies;

  return {
    ...career,
    xp: newXp,
    rank: getCareerRank(newXp),
    matchesPlayed: career.matchesPlayed + 1,
    wins: career.wins + (summary.userWon ? 1 : 0),
    runs: career.runs + summary.userScore,
    highScore: Math.max(career.highScore, summary.userScore),
    fours: career.fours + summary.fours,
    sixes: career.sixes + summary.sixes,
    trophies,
  };
}

export function generateKnockoutTournament(
  name: string,
  format: MatchFormat,
  overs: number,
  userTeamId: string,
  allTeamIds: string[]
): TournamentState {
  const others = allTeamIds.filter((id) => id !== userTeamId).slice(0, 7);
  const teams = [userTeamId, ...others];
  while (teams.length < 4) {
    teams.push(allTeamIds[teams.length % allTeamIds.length]);
  }
  const size = teams.length >= 8 ? 8 : 4;
  const seeded = teams.slice(0, size);

  const fixtures: TournamentFixture[] = [];
  if (size === 8) {
    for (let i = 0; i < 4; i++) {
      fixtures.push({
        id: `qf_${i + 1}`,
        round: 'Quarter-Final',
        teamAId: seeded[i * 2],
        teamBId: seeded[i * 2 + 1],
      });
    }
    fixtures.push({ id: 'sf_1', round: 'Semi-Final', teamAId: 'TBD', teamBId: 'TBD' });
    fixtures.push({ id: 'sf_2', round: 'Semi-Final', teamAId: 'TBD', teamBId: 'TBD' });
    fixtures.push({ id: 'final', round: 'Final', teamAId: 'TBD', teamBId: 'TBD' });
  } else {
    fixtures.push({ id: 'sf_1', round: 'Semi-Final', teamAId: seeded[0], teamBId: seeded[1] });
    fixtures.push({ id: 'sf_2', round: 'Semi-Final', teamAId: seeded[2], teamBId: seeded[3] });
    fixtures.push({ id: 'final', round: 'Final', teamAId: 'TBD', teamBId: 'TBD' });
  }

  return {
    id: `trn_${Date.now()}`,
    name,
    format,
    overs,
    teamIds: seeded,
    userTeamId,
    fixtures,
    status: 'active',
    createdAt: Date.now(),
  };
}

export function advanceTournamentFixture(
  tournament: TournamentState,
  fixtureId: string,
  winnerId: string,
  scoreSummary: string
): TournamentState {
  const fixtures = tournament.fixtures.map((f) =>
    f.id === fixtureId ? { ...f, winnerId, scoreSummary } : { ...f }
  );

  // Auto-simulate any remaining matchups in the same round without user
  const byId = (id: string) => fixtures.find((f) => f.id === id);
  const autoSim = (f?: TournamentFixture) => {
    if (f && !f.winnerId && f.teamAId !== 'TBD' && f.teamBId !== 'TBD') {
      if (f.teamAId !== tournament.userTeamId && f.teamBId !== tournament.userTeamId) {
        f.winnerId = Math.random() < 0.5 ? f.teamAId : f.teamBId;
        f.scoreSummary = 'Simulated';
      }
    }
  };

  if (byId('qf_1')) {
    ['qf_1', 'qf_2', 'qf_3', 'qf_4'].forEach((id) => autoSim(byId(id)));
    const sf1 = byId('sf_1');
    const sf2 = byId('sf_2');
    if (sf1) {
      if (byId('qf_1')?.winnerId) sf1.teamAId = byId('qf_1')!.winnerId!;
      if (byId('qf_2')?.winnerId) sf1.teamBId = byId('qf_2')!.winnerId!;
    }
    if (sf2) {
      if (byId('qf_3')?.winnerId) sf2.teamAId = byId('qf_3')!.winnerId!;
      if (byId('qf_4')?.winnerId) sf2.teamBId = byId('qf_4')!.winnerId!;
    }
  }

  ['sf_1', 'sf_2'].forEach((id) => autoSim(byId(id)));
  const finalMatch = byId('final');
  if (finalMatch) {
    if (byId('sf_1')?.winnerId) finalMatch.teamAId = byId('sf_1')!.winnerId!;
    if (byId('sf_2')?.winnerId) finalMatch.teamBId = byId('sf_2')!.winnerId!;
  }

  const completed = Boolean(finalMatch?.winnerId);
  return {
    ...tournament,
    fixtures,
    status: completed ? 'completed' : 'active',
    championId: finalMatch?.winnerId,
  };
}

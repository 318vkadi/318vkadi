import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeededRng,
  generateDelivery,
  generateDRSReview,
  getEnvironmentModifiers,
  resolveBallOutcome,
  sampleDeliveryPosition,
} from './physics';
import {
  advanceTournamentFixture,
  applyBallOutcome,
  buildMatchSummary,
  calcRunRate,
  calcStrikeRate,
  createInnings,
  findNextBowlerIndex,
  formatOvers,
  generateKnockoutTournament,
  getCareerRank,
  getMaxBowlerBalls,
  getPowerplayInfo,
} from './matchState';
import { BUILT_IN_TEAMS, STADIUMS } from './squads';

const india = BUILT_IN_TEAMS.find((t) => t.id === 'ind')!;
const australia = BUILT_IN_TEAMS.find((t) => t.id === 'aus')!;
const mcg = STADIUMS.find((s) => s.id === 'mcg')!;
const lords = STADIUMS.find((s) => s.id === 'lords')!;

test('overcast weather amplifies swing and dusty pitch amplifies spin', () => {
  const sunny = getEnvironmentModifiers('SUNNY', 'BALANCED');
  const overcast = getEnvironmentModifiers('OVERCAST', 'GREEN');
  const dusty = getEnvironmentModifiers('SUNNY', 'DUSTY');

  assert.ok(overcast.swingMultiplier > sunny.swingMultiplier);
  assert.ok(dusty.spinMultiplier > sunny.spinMultiplier);
  assert.ok(dusty.bounceMultiplier < sunny.bounceMultiplier);
});

test('delivery swing and spin shift lateral ball path predictably', () => {
  const delivery = {
    type: 'INSWINGER' as const,
    line: 0.3,
    length: 0.35,
    speedKmh: 142,
    swingFactor: -0.7,
    spinFactor: -0.5,
    bounceHeight: 1.0,
    pitchBounceT: 0.65,
    isNoBall: false,
    isWide: false,
  };

  const atRelease = sampleDeliveryPosition(delivery, 0);
  const atBounce = sampleDeliveryPosition(delivery, delivery.pitchBounceT);
  const atCrease = sampleDeliveryPosition(delivery, 1.0);

  assert.equal(atBounce.hasBounced, false);
  assert.equal(atCrease.hasBounced, true);
  assert.ok(atBounce.x < delivery.line, 'inswinger swings left in air');
  assert.ok(atCrease.x < atBounce.x, 'negative spin cuts further left after bounce');
  assert.ok(atRelease.z > 1.8, 'released from overhead');
});

test('perfect lofted timing clears boundary for SIX', () => {
  const rng = createSeededRng(42);
  const delivery = generateDelivery(
    australia.players[8],
    'SUNNY',
    'HARD',
    'EASY',
    'T20',
    { type: 'STOCK', line: 0.05, length: 0.25, speedKmh: 142 },
    rng
  );
  const outcome = resolveBallOutcome({
    delivery,
    shotType: 'LOFT',
    timingDeltaSec: 0.01,
    batter: india.players[3],
    bowler: australia.players[8],
    stadium: lords,
    weather: 'SUNNY',
    pitch: 'HARD',
    format: 'T20',
    rng,
  });

  assert.equal(outcome.timing, 'PERFECT');
  assert.equal(outcome.isWicket, false);
  assert.ok(outcome.runs >= 4, `expected boundary, got ${outcome.runs}`);
});

test('missing a straight delivery on stumps produces BOWLED', () => {
  const delivery = {
    type: 'YORKER' as const,
    line: 0,
    length: 0.08,
    speedKmh: 145,
    swingFactor: 0,
    spinFactor: 0,
    bounceHeight: 0.85,
    pitchBounceT: 0.56,
    isNoBall: false,
    isWide: false,
  };
  const outcome = resolveBallOutcome({
    delivery,
    shotType: 'STRAIGHT',
    timingDeltaSec: null,
    batter: india.players[0],
    bowler: australia.players[9],
    stadium: mcg,
    weather: 'SUNNY',
    pitch: 'BALANCED',
    format: 'T20',
    rng: createSeededRng(7),
  });

  assert.equal(outcome.isWicket, true);
  assert.equal(outcome.dismissal, 'BOWLED');
});

test('DRS Hawk-Eye overturns wrong NOT_OUT LBW and UltraEdge detects spikes', () => {
  const straightFull = {
    type: 'YORKER' as const,
    line: 0.0,
    length: 0.14,
    speedKmh: 140,
    swingFactor: 0,
    spinFactor: 0,
    bounceHeight: 0.8,
    pitchBounceT: 0.58,
    isNoBall: false,
    isWide: false,
  };

  const lbwReview = generateDRSReview(
    'LBW',
    straightFull,
    false,
    'NOT_OUT',
    'Batter A',
    'Bowler B',
    createSeededRng(10)
  );
  assert.equal(lbwReview.pitching, 'IN_LINE');
  assert.equal(lbwReview.impact, 'IN_LINE');
  assert.equal(lbwReview.wickets, 'HITTING');
  assert.equal(lbwReview.finalDecision, 'OUT');

  const edgeReview = generateDRSReview(
    'CAUGHT_BEHIND',
    straightFull,
    true,
    'NOT_OUT',
    'Batter A',
    'Bowler B',
    createSeededRng(11)
  );
  assert.equal(edgeReview.ultraEdgeSpike, true);
  assert.equal(edgeReview.finalDecision, 'OUT');
  assert.ok(edgeReview.spikeSeries.some((v) => Math.abs(v) > 0.6));
});

test('innings state machine rotates strike, counts overs, and detects chase win', () => {
  let inn = createInnings(india, australia, 12, 7);
  const single = {
    runs: 1,
    extras: 0,
    isBoundaryFour: false,
    isBoundarySix: false,
    isWicket: false,
    dismissal: 'NONE' as const,
    timing: 'GOOD' as const,
    shotType: 'LEFT' as const,
    exitSpeed: 22,
    launchAngleDeg: 10,
    azimuthDeg: -40,
    landingDistMeters: 30,
    commentary: 'Single',
    drsAvailable: false,
  };

  inn = applyBallOutcome(inn, single, india, australia, 10);
  assert.equal(inn.runs, 1);
  assert.equal(inn.balls, 1);
  assert.equal(inn.strikerIndex, 1, 'odd runs swap strike');
  assert.equal(formatOvers(inn.balls), '0.1');
  assert.equal(calcRunRate(inn.runs, inn.balls), '6.00');
  assert.equal(calcStrikeRate(1, 1), 100);

  const six = { ...single, runs: 6, isBoundarySix: true };
  inn = applyBallOutcome(inn, six, india, australia, 10);
  assert.equal(inn.runs, 7);
  assert.equal(inn.isComplete, true, 'chasing target marks innings complete');
});

test('career ranks and knockout tournament advancement work properly', () => {
  assert.equal(getCareerRank(0), 'Rookie');
  assert.equal(getCareerRank(1200), 'Domestic Star');
  assert.equal(getCareerRank(5000), 'World Legend');

  let t = generateKnockoutTournament('World Cup', 'T20', 5, 'ind', ['ind', 'aus', 'eng', 'rsa']);
  assert.equal(t.fixtures.length, 3);
  t = advanceTournamentFixture(t, 'sf_1', 'ind', 'IND won by 22 runs');
  const finalFixture = t.fixtures.find((f) => f.id === 'final')!;
  assert.equal(finalFixture.teamAId, 'ind');
  assert.notEqual(finalFixture.teamBId, 'TBD');
});

test('Easy, Medium, and Hard modes scale pace and swing distinctly', () => {
  const bowler = australia.players.find((p) => p.id === 'aus_starc')!;
  const easy = generateDelivery(bowler, 'OVERCAST', 'GREEN', 'EASY', 'T20', { type: 'INSWINGER' }, createSeededRng(9));
  const medium = generateDelivery(bowler, 'OVERCAST', 'GREEN', 'MEDIUM', 'T20', { type: 'INSWINGER' }, createSeededRng(9));
  const hard = generateDelivery(bowler, 'OVERCAST', 'GREEN', 'HARD', 'T20', { type: 'INSWINGER' }, createSeededRng(9));

  assert.ok(easy.speedKmh < medium.speedKmh && medium.speedKmh < hard.speedKmh);
  assert.ok(Math.abs(easy.swingFactor) < Math.abs(medium.swingFactor) && Math.abs(medium.swingFactor) < Math.abs(hard.swingFactor));
});

test('India and all 10 IPL 2026 squads feature updated players cleanly', () => {
  const indIds = india.players.map((p) => p.id);
  assert.equal(indIds[0], 'ind_rohit');
  assert.equal(indIds[1], 'ind_gill');
  assert.equal(indIds[2], 'ind_kohli');
  assert.ok(indIds.includes('ind_bumrah'));

  const iplTeams = BUILT_IN_TEAMS.filter((t) => t.group === 'IPL');
  assert.equal(iplTeams.length, 10, 'must include all 10 IPL franchises');
  iplTeams.forEach((team) => {
    assert.ok(team.players.length >= 11, `${team.shortCode} must have at least 11 players`);
  });

  const byId = (id: string) => BUILT_IN_TEAMS.find((t) => t.id === id)!;
  assert.ok(byId('ipl_rcb').players.some((p) => p.id === 'ind_kohli'));
  assert.ok(byId('ipl_mi').players.some((p) => p.id === 'ind_rohit'));
  assert.ok(byId('ipl_mi').players.some((p) => p.id === 'ind_bumrah'));
  assert.ok(byId('ipl_csk').players.some((p) => p.id === 'ind_dhoni'));
  assert.ok(byId('ipl_csk').players.some((p) => p.id === 'ind_samson'));
  assert.ok(byId('ipl_kkr').players.some((p) => p.id === 'aus_green'));
  assert.ok(byId('ipl_srh').players.some((p) => p.id === 'rsa_klaasen'));
  assert.ok(byId('ipl_rr').players.some((p) => p.id === 'ind_jadeja'));
  assert.ok(byId('ipl_dc').players.some((p) => p.id === 'ind_rahul'));
  assert.ok(byId('ipl_pbks').players.some((p) => p.id === 'ind_iyer'));
  assert.ok(byId('ipl_gt').players.some((p) => p.id === 'ind_gill'));
  assert.ok(byId('ipl_lsg').players.some((p) => p.id === 'ind_pant'));
});

test('balls missing visible stumps do not bowl batter and fair swings connect cleanly', () => {
  const outsideOff = {
    type: 'STOCK' as const,
    line: 0.24,
    length: 0.35,
    speedKmh: 138,
    swingFactor: 0,
    spinFactor: 0,
    bounceHeight: 1.0,
    pitchBounceT: 0.62,
    isNoBall: false,
    isWide: false,
  };
  const leaveOutside = resolveBallOutcome({
    delivery: outsideOff,
    shotType: 'DEFEND',
    timingDeltaSec: null,
    batter: india.players[0],
    bowler: australia.players[8],
    stadium: mcg,
    weather: 'SUNNY',
    pitch: 'BALANCED',
    format: 'T20',
    difficulty: 'MEDIUM',
    rng: createSeededRng(3),
  });
  assert.equal(leaveOutside.dismissal === 'BOWLED', false, 'ball missing stumps must not bowl batter');

  const fairSwing = resolveBallOutcome({
    delivery: { ...outsideOff, line: 0.05 },
    shotType: 'STRAIGHT',
    timingDeltaSec: 0.08,
    batter: india.players[0],
    bowler: australia.players[8],
    stadium: mcg,
    weather: 'SUNNY',
    pitch: 'BALANCED',
    format: 'T20',
    difficulty: 'MEDIUM',
    rng: createSeededRng(5),
  });
  assert.ok(fairSwing.timing === 'PERFECT' || fairSwing.timing === 'GOOD', `expected clean connection, got ${fairSwing.timing}`);
  assert.equal(fairSwing.isWicket, false);
});

test('ICC Free Hit carries over on a Wide and expires after a legal ball', () => {
  let inn = createInnings(india, australia, 30, null, 'T20');
  const baseBall = {
    runs: 0,
    extras: 0,
    isBoundaryFour: false,
    isBoundarySix: false,
    isWicket: false,
    dismissal: 'NONE' as const,
    timing: 'MISS' as const,
    shotType: 'DEFEND' as const,
    exitSpeed: 0,
    launchAngleDeg: 0,
    azimuthDeg: 0,
    landingDistMeters: 0,
    commentary: '',
    drsAvailable: false,
  };

  inn = applyBallOutcome(inn, { ...baseBall, extras: 1, extraType: 'NO_BALL' }, india, australia, 10);
  assert.equal(inn.freeHit, true, 'no-ball awards Free Hit');
  assert.equal(inn.balls, 0, 'no-ball does not increment legal balls');
  assert.equal(inn.batterStats[india.players[0].id].balls, 1, 'no-ball counts as ball faced');

  inn = applyBallOutcome(inn, { ...baseBall, extras: 1, extraType: 'WIDE' }, india, australia, 10);
  assert.equal(inn.freeHit, true, 'wide on Free Hit must carry Free Hit over');
  assert.equal(inn.balls, 0, 'wide does not increment legal balls');
  assert.equal(inn.batterStats[india.players[0].id].balls, 1, 'wide does not count as ball faced');

  // Even a bowled outcome on Free Hit cannot dismiss batter
  inn = applyBallOutcome(inn, { ...baseBall, isWicket: true, dismissal: 'BOWLED' }, india, australia, 10);
  assert.equal(inn.wickets, 0, 'Free Hit protects batter from being bowled');
  assert.equal(inn.freeHit, false, 'legal ball clears Free Hit');
  assert.equal(inn.balls, 1);
});

test('ICC format DRS counts, Powerplay phases, and max overs per bowler enforced', () => {
  const testInn = createInnings(india, australia, 90, null, 'TEST');
  assert.equal(testInn.drsReviewsRemaining, 3);
  assert.equal(getPowerplayInfo(testInn).phase, 'TEST');
  assert.equal(getMaxBowlerBalls(testInn), Infinity);

  const t20Inn = createInnings(india, australia, 120, null, 'T20');
  assert.equal(t20Inn.drsReviewsRemaining, 2);
  assert.equal(t20Inn.powerplayOvers, 6);
  assert.equal(getPowerplayInfo(t20Inn).active, true);
  assert.equal(getPowerplayInfo(t20Inn).maxFieldersOutside, 2);
  assert.equal(getMaxBowlerBalls(t20Inn), 24, '20-over T20 caps bowlers at 4 overs (24 balls)');

  const postPP = { ...t20Inn, balls: 36 };
  assert.equal(getPowerplayInfo(postPP).active, false);
  assert.equal(getPowerplayInfo(postPP).maxFieldersOutside, 5);

  const stats = { ...t20Inn.bowlerStats };
  const firstIdx = findNextBowlerIndex(australia, -1);
  stats[australia.players[firstIdx].id] = { ...stats[australia.players[firstIdx].id], balls: 24 };
  const nextIdx = findNextBowlerIndex(australia, (firstIdx + 1) % australia.players.length, stats, 24);
  assert.notEqual(nextIdx, firstIdx, 'bowler who hit 4-over limit must not be selected again');
});

test('ICC Law 36.1.3 LBW allows outside-off OUT only when no shot is offered', () => {
  // With pitchBounceT = 0.80, at crease (t=1.0) u=1.0; at stumps (t=1.14) u=1.70
  // spinFactor = -1.15 adds 0.42 * -1.15 * 0.70 = -0.338 lateral nip from crease to stumps!
  const nippingInFromOff = {
    type: 'OFF_SPIN' as const,
    line: 0.42,
    length: 0.12,
    speedKmh: 90,
    swingFactor: 0.15,
    spinFactor: -1.15,
    bounceHeight: 0.78,
    pitchBounceT: 0.80,
    isNoBall: false,
    isWide: false,
  };
  const atCrease = sampleDeliveryPosition(nippingInFromOff, 1.0);
  const atStumps = sampleDeliveryPosition(nippingInFromOff, 1.14);
  // Adjust line deterministically to put impact squarely at +0.42
  const shift = 0.42 - atCrease.x;
  const calibrated = { ...nippingInFromOff, line: nippingInFromOff.line + shift };
  const c2 = sampleDeliveryPosition(calibrated, 1.0);
  const s2 = sampleDeliveryPosition(calibrated, 1.14);

  assert.ok(c2.x > 0.36, `expected crease impact > 0.36, got ${c2.x.toFixed(3)}`);
  assert.ok(Math.abs(s2.x) <= 0.165 && s2.z <= 0.72, `expected hitting stumps, got x=${s2.x.toFixed(3)}, z=${s2.z.toFixed(3)} (raw s=${atStumps.x.toFixed(3)})`);

  const shotRes = generateDRSReview('LBW', calibrated, false, 'NOT_OUT', 'A', 'B', createSeededRng(1), true);
  const leaveRes = generateDRSReview('LBW', calibrated, false, 'NOT_OUT', 'A', 'B', createSeededRng(1), false);
  assert.equal(shotRes.impact, 'OUTSIDE_OFF');
  assert.equal(shotRes.wickets, 'HITTING');
  assert.equal(shotRes.finalDecision, 'NOT_OUT', 'impact outside off with shot offered is NOT OUT');
  assert.equal(leaveRes.finalDecision, 'OUT', 'impact outside off with no shot offered is OUT when hitting stumps');
});

test('ICC Byes/Leg-Byes do not credit batter runs or spoil bowler maidens, and Ties label correctly', () => {
  let inn = createInnings(india, australia, 60, null, 'T20');
  const dot = {
    runs: 0,
    extras: 0,
    isBoundaryFour: false,
    isBoundarySix: false,
    isWicket: false,
    dismissal: 'NONE' as const,
    timing: 'GOOD' as const,
    shotType: 'DEFEND' as const,
    exitSpeed: 10,
    launchAngleDeg: 5,
    azimuthDeg: 0,
    landingDistMeters: 10,
    commentary: '',
    drsAvailable: false,
  };
  const openerId = india.players[0].id;
  const bowlerId = australia.players[inn.currentBowlerIndex].id;

  // 5 dot balls + 1 leg bye = maiden over!
  for (let i = 0; i < 5; i++) {
    inn = applyBallOutcome(inn, dot, india, australia, 10);
  }
  inn = applyBallOutcome(inn, { ...dot, extras: 1, extraType: 'LEG_BYE' }, india, australia, 10);

  assert.equal(inn.runs, 1);
  assert.equal(inn.extras, 1);
  assert.equal(inn.batterStats[openerId].runs, 0, 'leg bye must not credit batter runs');
  assert.equal(inn.bowlerStats[bowlerId].runsConceded, 0, 'leg bye must not charge bowler');
  assert.equal(inn.bowlerStats[bowlerId].maidens, 1, '0 bowler-charged runs earns a maiden over');
  assert.equal(inn.recentBalls.at(-1), '1lb');

  const t20Tie = buildMatchSummary(
    { ...inn, runs: 50 },
    { ...inn, runs: 50, battingTeamId: australia.id, bowlingTeamId: india.id },
    {
      mode: 'QUICK',
      format: 'T20',
      overs: 5,
      wicketsLimit: 10,
      userTeamId: india.id,
      oppTeamId: australia.id,
      stadiumId: mcg.id,
      weather: 'SUNNY',
      pitch: 'BALANCED',
      difficulty: 'MEDIUM',
      userBatsFirst: true,
      playerName: 'Tester',
    },
    india,
    australia
  );
  assert.ok(t20Tie.marginText.includes('Super Over'));

  const testTie = buildMatchSummary(
    { ...inn, runs: 50 },
    { ...inn, runs: 50, battingTeamId: australia.id, bowlingTeamId: india.id },
    {
      mode: 'QUICK',
      format: 'TEST',
      overs: 10,
      wicketsLimit: 10,
      userTeamId: india.id,
      oppTeamId: australia.id,
      stadiumId: lords.id,
      weather: 'OVERCAST',
      pitch: 'BALANCED',
      difficulty: 'MEDIUM',
      userBatsFirst: true,
      playerName: 'Tester',
    },
    india,
    australia
  );
  assert.equal(testTie.marginText, 'Match Drawn');
});

test('ICC bouncer limit calls NO_BALL after quota and Test wide tolerance is wider than T20', () => {
  const highBouncer = {
    type: 'BOUNCER' as const,
    line: 0.05,
    length: 0.88,
    speedKmh: 146,
    swingFactor: 0,
    spinFactor: 0,
    bounceHeight: 1.48,
    pitchBounceT: 0.72,
    isNoBall: false,
    isWide: false,
  };
  const zAtStumps = sampleDeliveryPosition(highBouncer, 1.12).z;
  assert.ok(zAtStumps >= 1.38, `expected head-high bouncer >= 1.38m, got ${zAtStumps.toFixed(2)}m`);

  const t20SecondBouncer = resolveBallOutcome({
    delivery: highBouncer,
    shotType: 'DEFEND',
    timingDeltaSec: null,
    batter: india.players[0],
    bowler: australia.players[8],
    stadium: mcg,
    weather: 'SUNNY',
    pitch: 'HARD',
    format: 'T20',
    bouncersThisOver: 1,
    rng: createSeededRng(2),
  });
  assert.equal(t20SecondBouncer.extraType, 'NO_BALL', '2nd high bouncer in T20 over must be NO_BALL');

  const testSecondBouncer = resolveBallOutcome({
    delivery: highBouncer,
    shotType: 'DEFEND',
    timingDeltaSec: null,
    batter: india.players[0],
    bowler: australia.players[8],
    stadium: mcg,
    weather: 'SUNNY',
    pitch: 'HARD',
    format: 'TEST',
    bouncersThisOver: 1,
    rng: createSeededRng(2),
  });
  assert.notEqual(testSecondBouncer.extraType, 'NO_BALL', '2nd bouncer in Test over is allowed');

  const testThirdBouncer = resolveBallOutcome({
    delivery: highBouncer,
    shotType: 'DEFEND',
    timingDeltaSec: null,
    batter: india.players[0],
    bowler: australia.players[8],
    stadium: mcg,
    weather: 'SUNNY',
    pitch: 'HARD',
    format: 'TEST',
    bouncersThisOver: 2,
    rng: createSeededRng(2),
  });
  assert.equal(testThirdBouncer.extraType, 'NO_BALL', '3rd high bouncer in Test over must be NO_BALL');

  // Wide line threshold check across 100 seeded deliveries
  const testWides = Array.from({ length: 120 }, (_, i) =>
    generateDelivery(australia.players[8], 'SUNNY', 'BALANCED', 'MEDIUM', 'TEST', undefined, createSeededRng(i + 1))
  ).filter((d) => d.isWide).length;
  const t20Wides = Array.from({ length: 120 }, (_, i) =>
    generateDelivery(australia.players[8], 'SUNNY', 'BALANCED', 'MEDIUM', 'T20', undefined, createSeededRng(i + 1))
  ).filter((d) => d.isWide).length;
  assert.ok(testWides <= t20Wides, `Test should call <= wides than T20 (test=${testWides}, t20=${t20Wides})`);
});

test('Powerplay fielding restrictions measurably reduce deep loft catches', () => {
  const rngPP = createSeededRng(101);
  const rngMid = createSeededRng(101);
  const stockBall = {
    type: 'STOCK' as const,
    line: 0.0,
    length: 0.30,
    speedKmh: 136,
    swingFactor: 0,
    spinFactor: 0,
    bounceHeight: 1.0,
    pitchBounceT: 0.62,
    isNoBall: false,
    isWide: false,
  };
  let ppCatches = 0;
  let midCatches = 0;
  for (let i = 0; i < 300; i++) {
    const a = resolveBallOutcome({
      delivery: stockBall,
      shotType: 'LOFT',
      timingDeltaSec: 0.24,
      batter: india.players[0],
      bowler: australia.players[8],
      stadium: mcg,
      weather: 'SUNNY',
      pitch: 'BALANCED',
      format: 'T20',
      difficulty: 'MEDIUM',
      powerplayActive: true,
      rng: rngPP,
    });
    const b = resolveBallOutcome({
      delivery: stockBall,
      shotType: 'LOFT',
      timingDeltaSec: 0.24,
      batter: india.players[0],
      bowler: australia.players[8],
      stadium: mcg,
      weather: 'SUNNY',
      pitch: 'BALANCED',
      format: 'T20',
      difficulty: 'MEDIUM',
      powerplayActive: false,
      rng: rngMid,
    });
    if (a.dismissal === 'CAUGHT') ppCatches++;
    if (b.dismissal === 'CAUGHT') midCatches++;
  }
  assert.ok(ppCatches < midCatches, `expected fewer catches in PP (${ppCatches}) than post-PP (${midCatches})`);
});

test('Full 5-over match simulation maintains strict scoring, over, and bowler-quota invariants', () => {
  const rng = createSeededRng(318);
  let inn = createInnings(india, australia, 30, null, 'IPL');
  const maxBowlerBalls = getMaxBowlerBalls(inn);
  assert.equal(maxBowlerBalls, 6, '5-over IPL match caps each bowler at 1 over (6 balls)');

  const shots = ['LEFT', 'STRAIGHT', 'RIGHT', 'LOFT', 'DEFEND'] as const;
  let safetyCounter = 0;
  while (!inn.isComplete && safetyCounter < 120) {
    safetyCounter++;
    const bowler = australia.players[inn.currentBowlerIndex];
    const batter = india.players[inn.strikerIndex];
    const d = generateDelivery(bowler, 'DUSK_DEW', 'BALANCED', 'MEDIUM', 'IPL', undefined, rng);
    const shot = shots[Math.floor(rng() * shots.length)];
    const delta = rng() < 0.15 ? null : (rng() - 0.5) * 0.45;
    const outcome = resolveBallOutcome({
      delivery: d,
      shotType: shot,
      timingDeltaSec: delta,
      batter,
      bowler,
      stadium: mcg,
      weather: 'DUSK_DEW',
      pitch: 'BALANCED',
      format: 'IPL',
      difficulty: 'MEDIUM',
      freeHit: inn.freeHit,
      powerplayActive: getPowerplayInfo(inn).active,
      bouncersThisOver: inn.bouncersThisOver ?? 0,
      rng,
    });
    assert.ok(Number.isFinite(outcome.runs) && Number.isFinite(outcome.extras));
    inn = applyBallOutcome(inn, outcome, india, australia, 10);
  }

  assert.equal(inn.isComplete, true, 'innings must finish cleanly');
  const batterRunsSum = Object.values(inn.batterStats).reduce((s, b) => s + b.runs, 0);
  assert.equal(inn.runs, batterRunsSum + inn.extras, 'team total must equal batter runs + extras');
  const bowlerBallsSum = Object.values(inn.bowlerStats).reduce((s, b) => s + b.balls, 0);
  assert.equal(bowlerBallsSum, inn.balls, 'sum of bowler legal balls must equal innings legal balls');
  Object.values(inn.bowlerStats).forEach((b) => {
    assert.ok(b.balls <= maxBowlerBalls, `bowler ${b.name} bowled ${b.balls} balls > cap ${maxBowlerBalls}`);
  });
});

test('All built-in INTL, IPL, and BBL squads pass safety and schema integrity checks', () => {
  const hexRe = /^#[0-9a-fA-F]{3,8}$/;
  assert.ok(BUILT_IN_TEAMS.length >= 24, `expected >= 24 built-in teams, got ${BUILT_IN_TEAMS.length}`);
  BUILT_IN_TEAMS.forEach((team) => {
    assert.ok(team.name.length >= 2, `${team.id} name valid`);
    assert.match(team.primaryColor, hexRe, `${team.id} primaryColor hex`);
    assert.match(team.accentColor, hexRe, `${team.id} accentColor hex`);
    assert.ok(team.players.length >= 11, `${team.id} has >= 11 players`);
    const ids = new Set<string>();
    team.players.forEach((p) => {
      assert.ok(!ids.has(p.id), `duplicate player id ${p.id} in ${team.id}`);
      ids.add(p.id);
      (['t20', 'odi', 'test'] as const).forEach((fmt) => {
        const r = p.ratings[fmt];
        assert.ok(r.bat >= 1 && r.bat <= 99, `${p.id} ${fmt} bat rating valid`);
        assert.ok(r.bowl >= 1 && r.bowl <= 99, `${p.id} ${fmt} bowl rating valid`);
        assert.ok(r.field >= 1 && r.field <= 99, `${p.id} ${fmt} field rating valid`);
      });
    });
  });
});




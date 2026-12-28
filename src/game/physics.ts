import type {
  BallOutcome,
  DeliverySpec,
  DeliveryType,
  DifficultyLevel,
  DRSReviewData,
  MatchFormat,
  PitchType,
  Player,
  ShotType,
  Stadium,
  TimingGrade,
  WeatherType,
} from './types';
import { getRatingKey } from './squads';

export interface EnvironmentModifiers {
  swingMultiplier: number;
  spinMultiplier: number;
  bounceMultiplier: number;
  outfieldSpeed: number;
  catchPenalty: number; // probability modifier for slippery ball
  windDriftDeg: number;
  variableBounce: number;
}

export function getEnvironmentModifiers(
  weather: WeatherType,
  pitch: PitchType
): EnvironmentModifiers {
  let swingMultiplier = 1.0;
  let spinMultiplier = 1.0;
  let bounceMultiplier = 1.0;
  let outfieldSpeed = 1.0;
  let catchPenalty = 0.0;
  let windDriftDeg = 0.0;
  let variableBounce = 0.05;

  switch (weather) {
    case 'SUNNY':
      outfieldSpeed = 1.08;
      break;
    case 'OVERCAST':
      swingMultiplier = 1.65;
      bounceMultiplier = 1.02;
      break;
    case 'DUSK_DEW':
      swingMultiplier = 1.25;
      spinMultiplier = 0.85;
      outfieldSpeed = 1.12;
      catchPenalty = 0.09;
      break;
    case 'DRIZZLE':
      swingMultiplier = 1.45;
      spinMultiplier = 0.72;
      outfieldSpeed = 0.84;
      catchPenalty = 0.16;
      break;
    case 'WINDY':
      swingMultiplier = 1.38;
      windDriftDeg = 9.0;
      break;
  }

  switch (pitch) {
    case 'GREEN':
      swingMultiplier *= 1.3;
      bounceMultiplier *= 1.12;
      variableBounce = 0.1;
      break;
    case 'DUSTY':
      spinMultiplier *= 1.65;
      bounceMultiplier *= 0.84;
      variableBounce = 0.14;
      break;
    case 'HARD':
      bounceMultiplier *= 1.15;
      outfieldSpeed *= 1.06;
      variableBounce = 0.04;
      break;
    case 'CRACKED':
      spinMultiplier *= 1.45;
      variableBounce = 0.25;
      break;
    case 'BALANCED':
      break;
  }

  return {
    swingMultiplier,
    spinMultiplier,
    bounceMultiplier,
    outfieldSpeed,
    catchPenalty,
    windDriftDeg,
    variableBounce,
  };
}

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function isSpinner(style: Player['bowlStyle']): boolean {
  return style === 'OFF_SPIN' || style === 'LEG_SPIN' || style === 'LA_SPIN';
}

export function generateDelivery(
  bowler: Player,
  weather: WeatherType,
  pitch: PitchType,
  difficulty: DifficultyLevel,
  format: MatchFormat,
  forced?: Partial<Pick<DeliverySpec, 'type' | 'line' | 'length' | 'speedKmh'>>,
  rng: () => number = Math.random
): DeliverySpec {
  const env = getEnvironmentModifiers(weather, pitch);
  const rk = getRatingKey(format);
  const bowlSkill = bowler.ratings[rk].bowl / 100;
  const spinBowler = isSpinner(bowler.bowlStyle);
  const diffScale =
    difficulty === 'EASY' ? 0.68 : difficulty === 'MEDIUM' ? 0.94 : 1.24;
  const speedScale =
    difficulty === 'EASY' ? 0.86 : difficulty === 'MEDIUM' ? 1.0 : 1.1;

  const types: DeliveryType[] = spinBowler
    ? ['OFF_SPIN', 'LEG_SPIN', 'GOOGLY', 'STOCK', 'SLOWER']
    : bowler.bowlStyle === 'SWING'
      ? ['INSWINGER', 'OUTSWINGER', 'STOCK', 'YORKER', 'OFF_CUTTER']
      : ['STOCK', 'YORKER', 'BOUNCER', 'INSWINGER', 'OUTSWINGER', 'SLOWER'];

  const type: DeliveryType = forced?.type ?? types[Math.floor(rng() * types.length)];

  let speedKmh = (spinBowler ? 84 + rng() * 14 : 132 + bowlSkill * 16 + (rng() - 0.5) * 10) * speedScale;
  let line = (rng() - 0.5) * 1.15;
  let length = 0.25 + rng() * 0.55;
  let swingFactor = 0;
  let spinFactor = 0;
  let bounceHeight = env.bounceMultiplier;

  switch (type) {
    case 'YORKER':
      length = 0.04 + rng() * 0.12;
      line = (rng() - 0.5) * 0.35;
      speedKmh += spinBowler ? 4 : 5;
      swingFactor = (rng() - 0.5) * 0.22 * env.swingMultiplier;
      break;
    case 'BOUNCER':
      length = 0.78 + rng() * 0.18;
      bounceHeight *= 1.32;
      speedKmh += 3;
      break;
    case 'INSWINGER':
      swingFactor = -0.58 * env.swingMultiplier * bowlSkill * diffScale;
      line = 0.22 + rng() * 0.38;
      break;
    case 'OUTSWINGER':
      swingFactor = 0.58 * env.swingMultiplier * bowlSkill * diffScale;
      line = -0.15 + rng() * 0.35;
      break;
    case 'OFF_CUTTER':
      spinFactor = -0.45 * env.spinMultiplier * bowlSkill;
      speedKmh -= 11;
      break;
    case 'OFF_SPIN':
      spinFactor = -0.68 * env.spinMultiplier * bowlSkill * diffScale;
      length = 0.22 + rng() * 0.34;
      break;
    case 'LEG_SPIN':
      spinFactor = 0.74 * env.spinMultiplier * bowlSkill * diffScale;
      length = 0.24 + rng() * 0.34;
      break;
    case 'GOOGLY':
      spinFactor = -0.66 * env.spinMultiplier * bowlSkill * diffScale;
      speedKmh += 2;
      break;
    case 'SLOWER':
      speedKmh -= spinBowler ? 8 : 22;
      bounceHeight *= 0.88;
      break;
    case 'STOCK':
      swingFactor = (rng() - 0.5) * 0.18 * env.swingMultiplier;
      spinFactor = (rng() - 0.5) * (spinBowler ? 0.45 : 0.15) * env.spinMultiplier;
      break;
  }

  if (forced?.line !== undefined) line = forced.line;
  if (forced?.length !== undefined) length = forced.length;
  if (forced?.speedKmh !== undefined) speedKmh = forced.speedKmh;

  const isNoBall = !forced && rng() < 0.025;
  // ICC Law: Test cricket uses wider tramlines before calling a Wide than limited-overs cricket
  const wideLineThreshold = format === 'TEST' ? 1.04 : 0.90;
  const isWide = !forced && Math.abs(line) > wideLineThreshold;
  const pitchBounceT = 0.5 + length * 0.32; // near batter (0.52) to short (0.82)

  return {
    type,
    line: Math.max(-1.1, Math.min(1.1, line)),
    length: Math.max(0.02, Math.min(0.98, length)),
    speedKmh: Math.round(Math.max(72, Math.min(156, speedKmh))),
    swingFactor: Math.max(-1.15, Math.min(1.15, swingFactor)),
    spinFactor: Math.max(-1.15, Math.min(1.15, spinFactor)),
    bounceHeight: Math.max(0.65, Math.min(1.65, bounceHeight)),
    pitchBounceT: Math.max(0.46, Math.min(0.88, pitchBounceT)),
    isNoBall,
    isWide,
  };
}

/**
 * Computes lateral X (-1..+1 normalized pitch width) and height Z (meters)
 * for any normalized flight progress t in [0..1].
 * t = 0 is bowler release; t = 1 is batter popping crease.
 */
export function sampleDeliveryPosition(
  delivery: DeliverySpec,
  t: number
): { x: number; z: number; hasBounced: boolean } {
  const clamped = Math.max(0, Math.min(1.25, t));
  const releaseX = delivery.line * 0.28;
  const bounceT = delivery.pitchBounceT;

  if (clamped <= bounceT) {
    const u = clamped / bounceT;
    const airSwing = delivery.swingFactor * 0.36 * u * u;
    const x = releaseX + (delivery.line - releaseX) * u + airSwing;
    // parabolic drop from release height (~2.0m) down to ground (0m)
    const releaseH = 2.05;
    const arc = Math.sin(u * Math.PI) * (delivery.speedKmh < 105 ? 0.85 : 0.22);
    const z = Math.max(0, releaseH * (1 - u * u) + arc);
    return { x, z, hasBounced: false };
  }

  const u = (clamped - bounceT) / Math.max(0.08, 1 - bounceT);
  const swingAtBounce = delivery.swingFactor * 0.36;
  const xAtBounce = delivery.line + swingAtBounce;
  const seamTurn = delivery.spinFactor * 0.42 * u;
  const x = xAtBounce + seamTurn;
  const apex = (0.48 + delivery.length * 1.15) * delivery.bounceHeight;
  const z = Math.max(0, apex * (4 * u * (1 - u * 0.62)));
  return { x, z, hasBounced: true };
}

function buildUltraEdgeWave(spike: boolean, rng: () => number): number[] {
  const points: number[] = [];
  for (let i = 0; i < 40; i++) {
    const base = (rng() - 0.5) * 0.08;
    if (spike && i >= 18 && i <= 23) {
      const dist = Math.abs(i - 20.5);
      points.push(base + (1 - dist / 3) * (i % 2 === 0 ? 0.92 : -0.88));
    } else {
      points.push(base);
    }
  }
  return points;
}

export function generateDRSReview(
  appealType: 'LBW' | 'CAUGHT_BEHIND',
  delivery: DeliverySpec,
  actualEdge: boolean,
  onFieldDecision: 'OUT' | 'NOT_OUT',
  batterName: string,
  bowlerName: string,
  rng: () => number = Math.random,
  shotOffered: boolean = true
): DRSReviewData {
  const sampleAtCrease = sampleDeliveryPosition(delivery, 1.0);
  const sampleAtStumps = sampleDeliveryPosition(delivery, 1.14);
  const absImpact = Math.abs(sampleAtCrease.x);
  const absStumps = Math.abs(sampleAtStumps.x);

  const pitching: DRSReviewData['pitching'] =
    delivery.line < -0.44 ? 'OUTSIDE_LEG' : delivery.line > 0.44 ? 'OUTSIDE_OFF' : 'IN_LINE';

  const impact: DRSReviewData['impact'] =
    absImpact <= 0.24 ? 'IN_LINE' : absImpact <= 0.36 ? 'UMPIRES_CALL' : sampleAtCrease.x > 0 ? 'OUTSIDE_OFF' : 'OUTSIDE_LEG';

  let wickets: DRSReviewData['wickets'] = 'MISSING';
  if (absStumps <= 0.165 && sampleAtStumps.z <= 0.72) {
    wickets = 'HITTING';
  } else if (absStumps <= 0.24 && sampleAtStumps.z <= 0.8) {
    wickets = 'UMPIRES_CALL';
  }

  let finalDecision: 'OUT' | 'NOT_OUT' = onFieldDecision;
  let isUmpiresCall = false;

  if (appealType === 'CAUGHT_BEHIND') {
    finalDecision = actualEdge ? 'OUT' : 'NOT_OUT';
  } else {
    // ICC Law 36.1.3: Impact outside off is NOT OUT when playing a shot,
    // but IS eligible for OUT when no shot is offered and ball hits the stumps.
    const illegalOutsideOff = shotOffered && impact === 'OUTSIDE_OFF';
    if (
      actualEdge ||
      pitching === 'OUTSIDE_LEG' ||
      illegalOutsideOff ||
      impact === 'OUTSIDE_LEG' ||
      wickets === 'MISSING'
    ) {
      finalDecision = 'NOT_OUT';
    } else if ((shotOffered && impact === 'UMPIRES_CALL') || wickets === 'UMPIRES_CALL') {
      finalDecision = onFieldDecision;
      isUmpiresCall = true;
    } else {
      finalDecision = 'OUT';
    }
  }

  const ballPath: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const p = sampleDeliveryPosition(delivery, t);
    ballPath.push({ x: p.x, y: t, z: p.z });
  }
  const projectedPath: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = 1.0 + i * 0.035;
    const p = sampleDeliveryPosition(delivery, t);
    projectedPath.push({ x: p.x, y: t, z: p.z });
  }

  return {
    id: `drs_${Date.now()}_${Math.floor(rng() * 9999)}`,
    appealType,
    onFieldDecision,
    finalDecision,
    isUmpiresCall,
    pitching,
    impact,
    wickets,
    ultraEdgeSpike: actualEdge,
    spikeSeries: buildUltraEdgeWave(actualEdge, rng),
    ballPath,
    projectedPath,
    batterName,
    bowlerName,
  };
}

export interface ResolveShotInput {
  delivery: DeliverySpec;
  shotType: ShotType;
  /** Timing delta in seconds relative to sweet spot (0 = perfect, negative = early, positive = late) */
  timingDeltaSec: number | null; // null = player didn't swing (left the ball)
  batter: Player;
  bowler: Player;
  stadium: Stadium;
  weather: WeatherType;
  pitch: PitchType;
  format: MatchFormat;
  difficulty?: DifficultyLevel;
  freeHit?: boolean;
  powerplayActive?: boolean;
  bouncersThisOver?: number;
  rng?: () => number;
}

export function resolveBallOutcome(input: ResolveShotInput): BallOutcome {
  const {
    delivery,
    shotType,
    timingDeltaSec,
    batter,
    bowler,
    stadium,
    weather,
    pitch,
    format,
    difficulty = 'MEDIUM',
    freeHit = false,
    powerplayActive = false,
    bouncersThisOver = 0,
  } = input;
  const rng = input.rng ?? Math.random;
  const env = getEnvironmentModifiers(weather, pitch);
  const rk = getRatingKey(format);
  const batSkill = batter.ratings[rk].bat / 100;
  const creasePos = sampleDeliveryPosition(delivery, 1.0);
  const stumpPos = sampleDeliveryPosition(delivery, 1.12);
  const isBouncer = delivery.type === 'BOUNCER';
  const maxBouncersPerOver = format === 'T20' ? 1 : 2;
  const tag = (o: BallOutcome): BallOutcome => (isBouncer ? { ...o, isBouncer: true } : o);

  // Extras: wide (if batter leaves)
  if (delivery.isWide && timingDeltaSec === null) {
    return tag({
      runs: 0,
      extras: 1,
      extraType: 'WIDE',
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: 'NONE',
      timing: 'MISS',
      shotType,
      exitSpeed: 0,
      launchAngleDeg: 0,
      azimuthDeg: 0,
      landingDistMeters: 0,
      commentary: freeHit
        ? 'Wide ball! Free Hit carries over to the next delivery.'
        : 'Wide ball! Drifts down the tramline.',
      drsAvailable: false,
    });
  }

  // ICC Bouncer Limit & Head-High Bouncer Rule (when batter leaves/ducks)
  if (isBouncer && timingDeltaSec === null && stumpPos.z >= 1.38) {
    if (bouncersThisOver >= maxBouncersPerOver) {
      return tag({
        runs: 0,
        extras: 1,
        extraType: 'NO_BALL',
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: 'NONE',
        timing: 'MISS',
        shotType: 'DEFEND',
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: 'No ball! Exceeds bouncer limit for the over — Free Hit next!',
        drsAvailable: false,
      });
    }
    if (stumpPos.z >= 1.52) {
      return tag({
        runs: 0,
        extras: 1,
        extraType: 'WIDE',
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: 'NONE',
        timing: 'MISS',
        shotType: 'DEFEND',
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: freeHit
          ? 'Wide for height! Free Hit carries over.'
          : 'Wide! Bouncer sailed over the batter’s head.',
        drsAvailable: false,
      });
    }
  }

  // Didn't swing / left ball alone
  if (timingDeltaSec === null) {
    // Only bowl the batter if the ball ACTUALLY hits the 3 visible stumps (width ~±0.165, height <= 0.72m)
    const hitsStumps = Math.abs(stumpPos.x) <= 0.165 && stumpPos.z <= 0.72;
    if (hitsStumps && !freeHit) {
      return tag({
        runs: 0,
        extras: delivery.isNoBall ? 1 : 0,
        extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: !delivery.isNoBall,
        dismissal: delivery.isNoBall ? 'NONE' : 'BOWLED',
        timing: 'MISS',
        shotType: 'DEFEND',
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: delivery.isNoBall
          ? 'No ball! Saved by the overstep — Free Hit next!'
          : 'Clean bowled! You left a straight ball on the stumps.',
        drsAvailable: false,
      });
    }

    // ICC Law 36.1.3: When NO shot is offered, LBW impact outside off IS eligible if ball hits stumps
    const closeLbw =
      creasePos.x >= -0.22 &&
      creasePos.x <= 0.42 &&
      Math.abs(stumpPos.x) <= 0.22 &&
      delivery.line >= -0.4 &&
      stumpPos.z <= 0.76 &&
      !freeHit &&
      !delivery.isNoBall;
    if (closeLbw && rng() < 0.35) {
      const actuallyOut = Math.abs(stumpPos.x) <= 0.165 && delivery.line >= -0.4 && stumpPos.z <= 0.72;
      const onFieldOut = actuallyOut ? rng() < 0.78 : rng() < 0.2;
      const drsData = generateDRSReview(
        'LBW',
        delivery,
        false,
        onFieldOut ? 'OUT' : 'NOT_OUT',
        batter.name,
        bowler.name,
        rng,
        false
      );
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: onFieldOut,
        dismissal: onFieldOut ? 'LBW' : 'NONE',
        timing: 'MISS',
        shotType: 'DEFEND',
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: onFieldOut
          ? 'No shot offered — trapped LBW! Review available.'
          : 'Close LBW shout turned down — review available!',
        drsAvailable: true,
        drsData,
      });
    }

    // Occasional Byes when a fast wide-ish delivery slips past the keeper
    if (
      !delivery.isNoBall &&
      !hitsStumps &&
      delivery.speedKmh >= 136 &&
      Math.abs(creasePos.x) > 0.38 &&
      rng() < 0.14
    ) {
      const byeRuns = rng() < 0.2 ? 4 : 1;
      return tag({
        runs: 0,
        extras: byeRuns,
        extraType: 'BYE',
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: 'NONE',
        timing: 'MISS',
        shotType: 'DEFEND',
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: byeRuns === 4 ? stadium.boundaryMeters : 18,
        commentary:
          byeRuns === 4
            ? 'FOUR BYES! Keeper had no chance!'
            : 'Beats the keeper — they scamper a bye.',
        drsAvailable: false,
      });
    }

    return tag({
      runs: 0,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: 'NONE',
      timing: 'MISS',
      shotType: 'DEFEND',
      exitSpeed: 0,
      launchAngleDeg: 0,
      azimuthDeg: 0,
      landingDistMeters: 0,
      commentary: delivery.isNoBall
        ? 'No ball called — Free Hit next!'
        : freeHit
          ? 'Free Hit dot ball — batter stays safe.'
          : 'Good leave — missing the stumps.',
      drsAvailable: false,
    });
  }

  // Player swung — generous, responsive, skill-rewarding Stick Cricket timing windows!
  const diffPerfect = difficulty === 'EASY' ? 0.125 : difficulty === 'MEDIUM' ? 0.095 : 0.072;
  const diffGood = difficulty === 'EASY' ? 0.23 : difficulty === 'MEDIUM' ? 0.185 : 0.145;
  const diffMistime = difficulty === 'EASY' ? 0.36 : difficulty === 'MEDIUM' ? 0.30 : 0.245;

  const skillBonus = (batSkill - 0.7) * 0.06;
  const movePenalty = (Math.abs(delivery.swingFactor) + Math.abs(delivery.spinFactor)) * 0.012;
  const absDelta = Math.abs(timingDeltaSec);

  // Classic Stick Cricket shot-line matching: playing the ball where it pitches widens sweet spot & power!
  const isLegBall = creasePos.x < -0.18;
  const isOffBall = creasePos.x > 0.18;
  const isWideMismatch =
    (shotType === 'LEFT' && creasePos.x > 0.42) ||
    (shotType === 'RIGHT' && creasePos.x < -0.42);
  const lineMatched =
    shotType === 'DEFEND' ||
    (shotType === 'STRAIGHT' && Math.abs(creasePos.x) <= 0.34) ||
    (shotType === 'LOFT' && Math.abs(creasePos.x) <= 0.42) ||
    (shotType === 'LEFT' && isLegBall) ||
    (shotType === 'RIGHT' && isOffBall);

  const lineBonus = lineMatched ? 0.022 : isWideMismatch ? -0.028 : 0;
  const perfectWindow = Math.max(0.055, diffPerfect + skillBonus + lineBonus - movePenalty);
  const goodWindow = Math.max(0.11, diffGood + skillBonus + lineBonus - movePenalty * 0.5);
  const mistimeWindow = Math.max(0.19, diffMistime + (lineMatched ? 0.02 : -0.015));

  let timing: TimingGrade;
  if (absDelta <= perfectWindow) {
    timing = 'PERFECT';
  } else if (absDelta <= goodWindow) {
    timing = 'GOOD';
  } else if (absDelta <= mistimeWindow) {
    // Only edge when swinging across a mismatched line OR genuinely late/early on tough swing
    const edgeChance = isWideMismatch
      ? 0.48
      : difficulty === 'HARD'
        ? 0.24
        : difficulty === 'MEDIUM'
          ? 0.16
          : 0.08;
    if (shotType !== 'DEFEND' && rng() < edgeChance) {
      timing = 'EDGE';
    } else {
      timing = timingDeltaSec < 0 ? 'EARLY' : 'LATE';
    }
  } else {
    timing = 'MISS';
  }

  // Genuine cricket blunder: wildly swinging completely across the wrong line on a good length can nick it
  if (isWideMismatch && timing === 'GOOD' && rng() < 0.24) {
    timing = 'EDGE';
  }

  if (timing === 'MISS') {
    const whyMissed = timingDeltaSec < 0 ? 'Way too early!' : 'Way too late!';
    // Only bowl the batter if the ball actually hits the 3 visible stumps!
    const hitsStumps = Math.abs(stumpPos.x) <= 0.165 && stumpPos.z <= 0.74 && !freeHit && !delivery.isNoBall;
    if (hitsStumps) {
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: true,
        dismissal: 'BOWLED',
        timing: 'MISS',
        shotType,
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: `BOWLED! ${whyMissed} Ball crashed into the stumps.`,
        drsAvailable: false,
      });
    }

    const lbwChance = Math.abs(creasePos.x) <= 0.22 && Math.abs(stumpPos.x) <= 0.22 && delivery.line >= -0.4 && stumpPos.z <= 0.76 && !freeHit && !delivery.isNoBall;
    if (lbwChance && rng() < 0.42) {
      const actuallyOut = Math.abs(stumpPos.x) <= 0.165 && delivery.line >= -0.4 && stumpPos.z <= 0.72;
      const onFieldOut = actuallyOut ? rng() < 0.78 : rng() < 0.22;
      const drsData = generateDRSReview('LBW', delivery, false, onFieldOut ? 'OUT' : 'NOT_OUT', batter.name, bowler.name, rng, true);
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: onFieldOut,
        dismissal: onFieldOut ? 'LBW' : 'NONE',
        timing: 'MISS',
        shotType,
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: onFieldOut ? `LBW! ${whyMissed} Trapped in front.` : 'Appeals for LBW — Not Out!',
        drsAvailable: true,
        drsData,
      });
    }

    // Leg Bye when a missed in-line ball clips the pads and rolls away
    if (!delivery.isNoBall && Math.abs(creasePos.x) <= 0.24 && rng() < 0.18) {
      return tag({
        runs: 0,
        extras: 1,
        extraType: 'LEG_BYE',
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: 'NONE',
        timing: 'MISS',
        shotType,
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: -35,
        landingDistMeters: 18,
        commentary: 'Off the pads — they sneak a leg bye!',
        drsAvailable: false,
      });
    }

    return tag({
      runs: 0,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: 'NONE',
      timing: 'MISS',
      shotType,
      exitSpeed: 0,
      launchAngleDeg: 0,
      azimuthDeg: 0,
      landingDistMeters: 0,
      commentary: delivery.isNoBall ? 'No ball! Swing and a miss on a freebie!' : `${whyMissed} Missed outside the stumps.`,
      drsAvailable: false,
    });
  }

  // Handle Edges & Nicks + Caught Behind / Slip Catch + UltraEdge DRS
  if (timing === 'EDGE') {
    const edgeTypes: Array<'INSIDE' | 'OUTSIDE' | 'TOP' | 'GLOVE'> = ['OUTSIDE', 'INSIDE', 'TOP', 'GLOVE'];
    const edgeType = edgeTypes[Math.floor(rng() * edgeTypes.length)];
    if ((edgeType === 'OUTSIDE' || edgeType === 'GLOVE') && !freeHit && !delivery.isNoBall) {
      const catchChance = 0.56 - env.catchPenalty;
      if (rng() < catchChance) {
        const drsData = generateDRSReview('CAUGHT_BEHIND', delivery, true, 'OUT', batter.name, bowler.name, rng);
        return tag({
          runs: 0,
          extras: 0,
          isBoundaryFour: false,
          isBoundarySix: false,
          isWicket: true,
          dismissal: 'CAUGHT',
          timing: 'EDGE',
          edgeType,
          shotType,
          exitSpeed: 18,
          launchAngleDeg: 18,
          azimuthDeg: edgeType === 'OUTSIDE' ? 145 : -145,
          landingDistMeters: 16,
          caughtBy: edgeType === 'GLOVE' ? 'Wicketkeeper' : 'First Slip',
          commentary:
            edgeType === 'GLOVE'
              ? 'Faint glove nick! Taken behind the stumps!'
              : 'Thick outside edge! Snatched at slip!',
          drsAvailable: true,
          drsData,
        });
      }
      // Dropped catch or flies past slip for 4
      if (rng() < 0.35) {
        return tag({
          runs: 4,
          extras: 0,
          isBoundaryFour: true,
          isBoundarySix: false,
          isWicket: false,
          dismissal: 'NONE',
          timing: 'EDGE',
          edgeType,
          shotType,
          exitSpeed: 29,
          launchAngleDeg: 8,
          azimuthDeg: 138,
          landingDistMeters: stadium.boundaryMeters + 2,
          droppedCatch: true,
          commentary: 'Edged and races past third slip for FOUR!',
          drsAvailable: false,
        });
      }
    }

    if (edgeType === 'TOP' && !freeHit && !delivery.isNoBall && rng() < 0.45 - env.catchPenalty) {
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: true,
        dismissal: 'CAUGHT',
        timing: 'EDGE',
        edgeType,
        shotType,
        exitSpeed: 15,
        launchAngleDeg: 64,
        azimuthDeg: (rng() - 0.5) * 40,
        landingDistMeters: 22,
        caughtBy: 'Mid-On',
        commentary: 'Top edge balloons high — simple catch inside the ring!',
        drsAvailable: false,
      });
    }

    // Safe edge single or dot
    const edgeRuns = rng() < 0.5 ? 1 : 0;
    return tag({
      runs: edgeRuns,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: 'NONE',
      timing: 'EDGE',
      edgeType,
      shotType,
      exitSpeed: 16,
      launchAngleDeg: 12,
      azimuthDeg: edgeType === 'INSIDE' ? -110 : 120,
      landingDistMeters: 24,
      commentary: edgeRuns === 1 ? 'Inside edge squirts away for a single.' : 'Edged! Falls safely short of slip.',
      drsAvailable: false,
    });
  }

  // Clean bat contact physics!
  const powerBase =
    shotType === 'DEFEND' ? 0.34 : shotType === 'LOFT' ? 1.18 : 0.94;
  const timingPower =
    timing === 'PERFECT' ? 1.14 : timing === 'GOOD' ? 0.92 : 0.62;
  const speedTransfer = 0.85 + (delivery.speedKmh / 145) * 0.25;
  const exitSpeed = (20 + batSkill * 16) * powerBase * timingPower * speedTransfer * (0.95 + rng() * 0.14);

  let launchAngleDeg =
    shotType === 'DEFEND'
      ? 4 + rng() * 6
      : shotType === 'LOFT'
        ? 29 + rng() * 14
        : timing === 'PERFECT'
          ? 14 + rng() * 16
          : 10 + rng() * 24;

  // Slightly early mistimed shots sky higher
  if (timing === 'EARLY' && shotType !== 'DEFEND') launchAngleDeg += 18;

  const baseAzimuth =
    shotType === 'LEFT'
      ? -48 + (rng() - 0.5) * 26
      : shotType === 'RIGHT'
        ? 48 + (rng() - 0.5) * 26
        : (rng() - 0.5) * 26;
  const azimuthDeg = baseAzimuth + (launchAngleDeg > 20 ? env.windDriftDeg : 0);

  // Simple ballistic + drag distance estimate in meters
  const rad = (launchAngleDeg * Math.PI) / 180;
  const g = 9.81;
  const airRange = (exitSpeed * exitSpeed * Math.sin(2 * rad)) / g;
  const dragAdj = shotType === 'LOFT' ? 0.82 : 0.88;
  const carryDist = airRange * dragAdj;
  const rollDist =
    (launchAngleDeg < 18 ? 22 : 12) *
    env.outfieldSpeed *
    timingPower *
    (powerplayActive ? 1.12 : 1.0);
  const totalDist = Math.round(carryDist + rollDist);

  // Defensive shot
  if (shotType === 'DEFEND') {
    const runs = timing === 'PERFECT' && rng() < 0.3 ? 1 : 0;
    return tag({
      runs,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: 'NONE',
      timing,
      shotType,
      exitSpeed: Math.round(exitSpeed),
      launchAngleDeg: Math.round(launchAngleDeg),
      azimuthDeg: Math.round(azimuthDeg),
      landingDistMeters: Math.max(8, totalDist),
      commentary: runs === 1 ? 'Soft hands — tucked into the gap for one.' : 'Solid forward defense.',
      drsAvailable: false,
    });
  }

  // SIX! Cleared the boundary on the full
  if (carryDist >= stadium.boundaryMeters && launchAngleDeg >= 20) {
    return tag({
      runs: 6,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
      isBoundaryFour: false,
      isBoundarySix: true,
      isWicket: false,
      dismissal: 'NONE',
      timing,
      shotType,
      exitSpeed: Math.round(exitSpeed),
      launchAngleDeg: Math.round(launchAngleDeg),
      azimuthDeg: Math.round(azimuthDeg),
      landingDistMeters: Math.round(carryDist),
      commentary:
        carryDist > stadium.boundaryMeters + 16
          ? `MONSTER SIX! ${Math.round(carryDist)}m into the top tier!`
          : `MASSIVE SIX! Dispatched cleanly over the rope (${Math.round(carryDist)}m)!`,
      drsAvailable: false,
    });
  }

  // Catching check for lofted / mistimed balls inside the boundary
  // Powerplay rule: only 2 fielders outside 30-yard circle drastically cuts deep catch chances!
  const catchable = launchAngleDeg >= 23 && carryDist >= 20 && carryDist < stadium.boundaryMeters + 1;
  if (catchable && timing !== 'PERFECT' && !freeHit && !delivery.isNoBall) {
    const baseCatch =
      (timing === 'EARLY' || timing === 'LATE' ? 0.62 : 0.34) - env.catchPenalty;
    const catchProb = powerplayActive ? baseCatch * 0.42 : baseCatch;
    if (rng() < catchProb) {
      const fielderPos =
        azimuthDeg < -25 ? 'Deep Mid-Wicket' : azimuthDeg > 25 ? 'Long-Off' : 'Straight Boundary';
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: true,
        dismissal: 'CAUGHT',
        timing,
        shotType,
        exitSpeed: Math.round(exitSpeed),
        launchAngleDeg: Math.round(launchAngleDeg),
        azimuthDeg: Math.round(azimuthDeg),
        landingDistMeters: Math.round(carryDist),
        caughtBy: fielderPos,
        commentary: `High in the air — CAUGHT by ${fielderPos}!`,
        drsAvailable: false,
      });
    }
  }

  // FOUR! Rolls/bounces past boundary rope
  if (totalDist >= stadium.boundaryMeters) {
    return tag({
      runs: 4,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
      isBoundaryFour: true,
      isBoundarySix: false,
      isWicket: false,
      dismissal: 'NONE',
      timing,
      shotType,
      exitSpeed: Math.round(exitSpeed),
      launchAngleDeg: Math.round(launchAngleDeg),
      azimuthDeg: Math.round(azimuthDeg),
      landingDistMeters: stadium.boundaryMeters + 2,
      commentary:
        timing === 'PERFECT'
          ? 'Cracked through the gap — races away for FOUR!'
          : 'Beats the chasing fielder to the rope for FOUR!',
      drsAvailable: false,
    });
  }

  // Running between the wickets: 0, 1, 2, or 3
  let runs = 0;
  if (totalDist >= 54) runs = 3;
  else if (totalDist >= 38) runs = 2;
  else if (totalDist >= 20) runs = 1;

  return tag({
    runs,
    extras: delivery.isNoBall ? 1 : 0,
    extraType: delivery.isNoBall ? 'NO_BALL' : undefined,
    isBoundaryFour: false,
    isBoundarySix: false,
    isWicket: false,
    dismissal: 'NONE',
    timing,
    shotType,
    exitSpeed: Math.round(exitSpeed),
    launchAngleDeg: Math.round(launchAngleDeg),
    azimuthDeg: Math.round(azimuthDeg),
    landingDistMeters: Math.max(12, totalDist),
    commentary:
      runs === 3
        ? 'Great placement! Running hard — they take THREE.'
        : runs === 2
          ? 'Pushed into the deep for a comfortable TWO.'
          : runs === 1
            ? 'Crisp single rotates the strike.'
            : 'Fielded cleanly inside the circle — dot ball.',
    drsAvailable: false,
  });
}

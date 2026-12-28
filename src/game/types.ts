export type MatchFormat = 'T20' | 'ODI' | 'TEST' | 'IPL' | 'BBL';
export type LeagueGroup = 'INTL' | 'IPL' | 'BBL' | 'CUSTOM';
export type WeatherType = 'SUNNY' | 'OVERCAST' | 'DUSK_DEW' | 'DRIZZLE' | 'WINDY';
export type PitchType = 'BALANCED' | 'GREEN' | 'DUSTY' | 'HARD' | 'CRACKED';
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';

export type PlayerRole = 'BAT' | 'WK' | 'ALL' | 'BOWL';
export type BattingHand = 'RHB' | 'LHB';
export type BowlingStyle =
  | 'FAST'
  | 'MEDIUM'
  | 'SWING'
  | 'OFF_SPIN'
  | 'LEG_SPIN'
  | 'LA_SPIN'
  | 'NONE';

export type HairStyle = 'short' | 'fade' | 'curly' | 'long' | 'bald' | 'spiky' | 'bun';
export type BeardStyle = 'none' | 'stubble' | 'full' | 'mustache' | 'goatee';

export interface FaceTraits {
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  beardStyle: BeardStyle;
  glasses?: boolean;
  headband?: boolean;
  browThickness?: number;
}

export interface Player {
  id: string;
  name: string;
  shortName: string;
  jerseyNumber: number;
  role: PlayerRole;
  batHand: BattingHand;
  bowlStyle: BowlingStyle;
  ratings: {
    t20: { bat: number; bowl: number; field: number };
    odi: { bat: number; bowl: number; field: number };
    test: { bat: number; bowl: number; field: number };
  };
  face: FaceTraits;
}

export interface Team {
  id: string;
  name: string;
  shortCode: string;
  group: LeagueGroup;
  primaryColor: string;
  accentColor: string;
  secondaryColor?: string;
  homeStadiumId: string;
  isCustom?: boolean;
  players: Player[];
}

export interface Stadium {
  id: string;
  name: string;
  city: string;
  country: string;
  boundaryMeters: number;
  skyTheme: 'day' | 'overcast' | 'dusk' | 'night';
  standColors: [string, string, string];
  turfColors: [string, string];
  defaultPitch: PitchType;
  defaultWeather: WeatherType;
  imageUrl?: string;
  crowdEnergy: number;
}

export type ShotType = 'LEFT' | 'STRAIGHT' | 'RIGHT' | 'LOFT' | 'DEFEND';
export type DeliveryType =
  | 'STOCK'
  | 'YORKER'
  | 'BOUNCER'
  | 'INSWINGER'
  | 'OUTSWINGER'
  | 'OFF_CUTTER'
  | 'LEG_SPIN'
  | 'OFF_SPIN'
  | 'GOOGLY'
  | 'SLOWER';

export interface DeliverySpec {
  type: DeliveryType;
  line: number; // -1 (wide leg for RHB) .. 0 (middle stump) .. +1 (wide off for RHB)
  length: number; // 0 (full toss/yorker near batter) .. 1 (short bouncer)
  speedKmh: number;
  swingFactor: number; // lateral acceleration in air (-1 .. +1)
  spinFactor: number; // lateral deviation after bounce (-1 .. +1)
  bounceHeight: number; // vertical rebound multiplier
  pitchBounceT: number; // normalized flight t where ball bounces (0.52 .. 0.88)
  isNoBall: boolean;
  isWide: boolean;
}

export type TimingGrade = 'PERFECT' | 'GOOD' | 'EARLY' | 'LATE' | 'EDGE' | 'MISS';
export type DismissalType = 'BOWLED' | 'CAUGHT' | 'LBW' | 'STUMPED' | 'RUN_OUT' | 'NONE';

export interface DRSReviewData {
  id: string;
  appealType: 'LBW' | 'CAUGHT_BEHIND';
  onFieldDecision: 'OUT' | 'NOT_OUT';
  finalDecision: 'OUT' | 'NOT_OUT';
  isUmpiresCall: boolean;
  pitching: 'IN_LINE' | 'OUTSIDE_OFF' | 'OUTSIDE_LEG';
  impact: 'IN_LINE' | 'UMPIRES_CALL' | 'OUTSIDE_OFF' | 'OUTSIDE_LEG';
  wickets: 'HITTING' | 'UMPIRES_CALL' | 'MISSING';
  ultraEdgeSpike: boolean;
  spikeSeries: number[]; // audio waveform points for UltraEdge UI
  ballPath: { x: number; y: number; z: number }[];
  projectedPath: { x: number; y: number; z: number }[];
  batterName: string;
  bowlerName: string;
}

export interface BallOutcome {
  runs: number;
  extras: number;
  extraType?: 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE';
  isBouncer?: boolean;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  isWicket: boolean;
  dismissal: DismissalType;
  timing: TimingGrade;
  edgeType?: 'INSIDE' | 'OUTSIDE' | 'TOP' | 'GLOVE';
  shotType: ShotType;
  exitSpeed: number; // m/s
  launchAngleDeg: number;
  azimuthDeg: number; // -80 (leg/left) .. 0 (straight) .. +80 (off/right)
  landingDistMeters: number;
  caughtBy?: string;
  droppedCatch?: boolean;
  commentary: string;
  drsAvailable: boolean;
  drsData?: DRSReviewData;
}

export interface BatterStats {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string;
}

export interface BowlerStats {
  playerId: string;
  name: string;
  balls: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
  maidens?: number;
}

export interface InningsState {
  battingTeamId: string;
  bowlingTeamId: string;
  format?: MatchFormat;
  powerplayOvers?: number;
  bouncersThisOver?: number;
  currentOverRuns?: number;
  drsLimit?: number;
  runs: number;
  wickets: number;
  balls: number; // legal balls bowled
  maxBalls: number;
  extras: number;
  target: number | null;
  strikerIndex: number;
  nonStrikerIndex: number;
  nextBatterIndex: number;
  currentBowlerIndex: number;
  recentBalls: string[]; // '0','1','2','4','6','W','Wd','Nb','1b','1lb'
  batterStats: Record<string, BatterStats>;
  bowlerStats: Record<string, BowlerStats>;
  drsReviewsRemaining: number;
  freeHit: boolean;
  isComplete: boolean;
}

export interface MatchConfig {
  mode: 'QUICK' | 'CAREER' | 'TOURNAMENT' | 'PRACTICE' | 'MINIGAME' | 'LOCAL_2P' | 'ONLINE';
  minigame?: 'TARGET_HIT' | 'SIX_STREAK' | 'YORKER_DEFENSE';
  format: MatchFormat;
  overs: number;
  wicketsLimit: number;
  userTeamId: string;
  oppTeamId: string;
  stadiumId: string;
  weather: WeatherType;
  pitch: PitchType;
  difficulty: DifficultyLevel;
  userBatsFirst: boolean;
  playerName: string;
  player2Name?: string;
}

export interface MatchResultSummary {
  winnerTeamId: string | null; // null for tie/draw
  marginText: string;
  userScore: number;
  userWickets: number;
  userBalls: number;
  oppScore: number;
  oppWickets: number;
  oppBalls: number;
  userWon: boolean;
  isTie: boolean;
  strikeRate: number;
  fours: number;
  sixes: number;
  bestBowlerText: string;
  playerOfMatch: string;
}

export interface CareerState {
  playerName: string;
  rank: 'Rookie' | 'Club Pro' | 'Domestic Star' | 'International' | 'World Legend';
  xp: number;
  matchesPlayed: number;
  wins: number;
  runs: number;
  wickets: number;
  highScore: number;
  fours: number;
  sixes: number;
  trophies: string[];
  minigameBest: {
    TARGET_HIT: number;
    SIX_STREAK: number;
    YORKER_DEFENSE: number;
  };
}

export interface TournamentFixture {
  id: string;
  round: string;
  teamAId: string;
  teamBId: string;
  winnerId?: string;
  scoreSummary?: string;
}

export interface TournamentState {
  id: string;
  name: string;
  format: MatchFormat;
  overs: number;
  teamIds: string[];
  userTeamId: string;
  fixtures: TournamentFixture[];
  status: 'active' | 'completed';
  championId?: string;
  createdAt: number;
}

export interface LeaderboardEntry {
  id: string;
  ownerId?: string;
  playerName: string;
  teamCode: string;
  format: MatchFormat | 'CAREER' | 'MINIGAME';
  score: number;
  wickets: number;
  strikeRate: number;
  label: string;
  createdAt: number;
  source: 'cloud' | 'local';
}

export type ActiveModal =
  | 'NONE'
  | 'MATCH_SETUP'
  | 'CAREER_HUB'
  | 'PRACTICE_HUB'
  | 'SQUADS_CREATOR'
  | 'MULTIPLAYER'
  | 'LEADERBOARD'
  | 'PAUSE'
  | 'INNINGS_BREAK'
  | 'MATCH_SUMMARY'
  | 'DRS';

export type ScreenMode = 'TITLE' | 'PLAYING';

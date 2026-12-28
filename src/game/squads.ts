import type {
  BattingHand,
  BowlingStyle,
  FaceTraits,
  MatchFormat,
  Player,
  PlayerRole,
  Stadium,
  Team,
} from './types';

function mkPlayer(
  id: string,
  name: string,
  shortName: string,
  jerseyNumber: number,
  role: PlayerRole,
  batHand: BattingHand,
  bowlStyle: BowlingStyle,
  bat: number,
  bowl: number,
  field: number,
  face: FaceTraits,
  overrides?: {
    testBat?: number;
    testBowl?: number;
    odiBat?: number;
    odiBowl?: number;
  }
): Player {
  const clamp = (v: number) => Math.max(35, Math.min(99, Math.round(v)));
  return {
    id,
    name,
    shortName,
    jerseyNumber,
    role,
    batHand,
    bowlStyle,
    ratings: {
      t20: { bat: clamp(bat), bowl: clamp(bowl), field: clamp(field) },
      odi: {
        bat: clamp(overrides?.odiBat ?? bat),
        bowl: clamp(overrides?.odiBowl ?? bowl),
        field: clamp(field),
      },
      test: {
        bat: clamp(overrides?.testBat ?? bat - 3),
        bowl: clamp(overrides?.testBowl ?? bowl + 2),
        field: clamp(field),
      },
    },
    face,
  };
}

export const STADIUMS: Stadium[] = [
  {
    id: 'mcg',
    name: 'Melbourne Cricket Ground',
    city: 'Melbourne',
    country: 'Australia',
    boundaryMeters: 80,
    skyTheme: 'day',
    standColors: ['#2a3946', '#1e4e6e', '#b98d30'],
    turfColors: ['#1f7a38', '#268941'],
    defaultPitch: 'HARD',
    defaultWeather: 'SUNNY',
    imageUrl: '/src/assets/images/stadium_mcg_day_1798426994919.jpg',
    crowdEnergy: 0.92,
  },
  {
    id: 'lords',
    name: "Lord's Cricket Ground",
    city: 'London',
    country: 'England',
    boundaryMeters: 68,
    skyTheme: 'overcast',
    standColors: ['#7d2e24', '#ded5c4', '#264331'],
    turfColors: ['#236c33', '#2a793b'],
    defaultPitch: 'GREEN',
    defaultWeather: 'OVERCAST',
    imageUrl: '/src/assets/images/stadium_lords_overcast_1798426993283.jpg',
    crowdEnergy: 0.78,
  },
  {
    id: 'wankhede',
    name: 'Wankhede Stadium',
    city: 'Mumbai',
    country: 'India',
    boundaryMeters: 66,
    skyTheme: 'dusk',
    standColors: ['#1f4b8c', '#b7322c', '#e6b13c'],
    turfColors: ['#1c7536', '#22833f'],
    defaultPitch: 'BALANCED',
    defaultWeather: 'DUSK_DEW',
    imageUrl: '/src/assets/images/stadium_wankhede_evening_1798426995754.jpg',
    crowdEnergy: 1.0,
  },
  {
    id: 'chinnaswamy',
    name: 'M. Chinnaswamy Stadium',
    city: 'Bengaluru',
    country: 'India',
    boundaryMeters: 62,
    skyTheme: 'night',
    standColors: ['#8c1d28', '#1b2029', '#d4a024'],
    turfColors: ['#1d7a39', '#258b43'],
    defaultPitch: 'HARD',
    defaultWeather: 'DUSK_DEW',
    imageUrl: '/src/assets/images/stadium_chinnaswamy_night_1798426996527.jpg',
    crowdEnergy: 1.0,
  },
  {
    id: 'eden',
    name: 'Eden Gardens',
    city: 'Kolkata',
    country: 'India',
    boundaryMeters: 71,
    skyTheme: 'night',
    standColors: ['#2f2159', '#c4962c', '#182438'],
    turfColors: ['#1c6d32', '#227c3a'],
    defaultPitch: 'DUSTY',
    defaultWeather: 'DUSK_DEW',
    crowdEnergy: 0.96,
  },
  {
    id: 'newlands',
    name: 'Newlands Cricket Ground',
    city: 'Cape Town',
    country: 'South Africa',
    boundaryMeters: 70,
    skyTheme: 'day',
    standColors: ['#1e5631', '#e8c44d', '#2f4558'],
    turfColors: ['#23783b', '#2b8845'],
    defaultPitch: 'GREEN',
    defaultWeather: 'WINDY',
    crowdEnergy: 0.85,
  },
  {
    id: 'gaddafi',
    name: 'Gaddafi Stadium',
    city: 'Lahore',
    country: 'Pakistan',
    boundaryMeters: 73,
    skyTheme: 'dusk',
    standColors: ['#1a5634', '#c9a646', '#25322b'],
    turfColors: ['#207436', '#27823e'],
    defaultPitch: 'BALANCED',
    defaultWeather: 'SUNNY',
    crowdEnergy: 0.92,
  },
  {
    id: 'dubai',
    name: 'Dubai International Stadium',
    city: 'Dubai',
    country: 'UAE',
    boundaryMeters: 72,
    skyTheme: 'night',
    standColors: ['#1f3a52', '#2e7d8c', '#d2a24a'],
    turfColors: ['#1f7236', '#277f3f'],
    defaultPitch: 'DUSTY',
    defaultWeather: 'DUSK_DEW',
    crowdEnergy: 0.88,
  },
];

// ---- 2026 INTERNATIONAL SQUADS ----
const INDIA: Team = {
  id: 'ind',
  name: 'India',
  shortCode: 'IND',
  group: 'INTL',
  primaryColor: '#1357b8',
  accentColor: '#f2781c',
  homeStadiumId: 'wankhede',
  players: [
    mkPlayer('ind_rohit', 'Rohit Sharma', 'R. Sharma', 45, 'BAT', 'RHB', 'OFF_SPIN', 93, 45, 83, { skinTone: '#ba835a', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'full' }, { odiBat: 96, testBat: 90 }),
    mkPlayer('ind_gill', 'Shubman Gill', 'S. Gill', 77, 'BAT', 'RHB', 'NONE', 92, 40, 89, { skinTone: '#c6936a', hairColor: '#1d1613', hairStyle: 'fade', beardStyle: 'stubble' }, { odiBat: 95, testBat: 88 }),
    mkPlayer('ind_kohli', 'Virat Kohli', 'V. Kohli', 18, 'BAT', 'RHB', 'MEDIUM', 95, 42, 93, { skinTone: '#c58f65', hairColor: '#1a1412', hairStyle: 'fade', beardStyle: 'full' }, { odiBat: 97, testBat: 93 }),
    mkPlayer('ind_jaiswal', 'Yashasvi Jaiswal', 'Y. Jaiswal', 64, 'BAT', 'LHB', 'LEG_SPIN', 91, 44, 86, { skinTone: '#c7926a', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'none' }, { testBat: 93, odiBat: 86 }),
    mkPlayer('ind_sky', 'Suryakumar Yadav', 'S. Yadav', 63, 'BAT', 'RHB', 'NONE', 95, 38, 88, { skinTone: '#b57b52', hairColor: '#151110', hairStyle: 'fade', beardStyle: 'full' }, { odiBat: 80, testBat: 72 }),
    mkPlayer('ind_iyer', 'Shreyas Iyer', 'S. Iyer', 96, 'BAT', 'RHB', 'OFF_SPIN', 89, 44, 87, { skinTone: '#b8825a', hairColor: '#1a1412', hairStyle: 'fade', beardStyle: 'full' }, { odiBat: 92, testBat: 84 }),
    mkPlayer('ind_rahul', 'KL Rahul', 'KL Rahul', 1, 'WK', 'RHB', 'NONE', 89, 35, 88, { skinTone: '#c28c64', hairColor: '#1b1512', hairStyle: 'fade', beardStyle: 'full' }, { odiBat: 91, testBat: 86 }),
    mkPlayer('ind_pant', 'Rishabh Pant', 'R. Pant', 17, 'WK', 'LHB', 'NONE', 90, 35, 85, { skinTone: '#c7926b', hairColor: '#191412', hairStyle: 'short', beardStyle: 'stubble' }, { testBat: 93, odiBat: 86 }),
    mkPlayer('ind_hardik', 'Hardik Pandya', 'H. Pandya', 33, 'ALL', 'RHB', 'FAST', 89, 85, 91, { skinTone: '#9e6b47', hairColor: '#1c1816', hairStyle: 'spiky', beardStyle: 'full' }),
    mkPlayer('ind_jadeja', 'Ravindra Jadeja', 'R. Jadeja', 8, 'ALL', 'LHB', 'LA_SPIN', 83, 88, 97, { skinTone: '#b77f56', hairColor: '#1b1411', hairStyle: 'short', beardStyle: 'full' }, { testBat: 87, testBowl: 94 }),
    mkPlayer('ind_axar', 'Axar Patel', 'A. Patel', 20, 'ALL', 'LHB', 'LA_SPIN', 81, 87, 87, { skinTone: '#bc8860', hairColor: '#181412', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('ind_bumrah', 'Jasprit Bumrah', 'J. Bumrah', 93, 'BOWL', 'RHB', 'FAST', 44, 98, 82, { skinTone: '#c4916a', hairColor: '#191411', hairStyle: 'fade', beardStyle: 'full' }, { testBowl: 98, odiBowl: 97 }),
    mkPlayer('ind_kuldeep', 'Kuldeep Yadav', 'K. Yadav', 23, 'BOWL', 'LHB', 'LEG_SPIN', 48, 92, 79, { skinTone: '#c18e67', hairColor: '#191411', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('ind_arshdeep', 'Arshdeep Singh', 'A. Singh', 2, 'BOWL', 'LHB', 'SWING', 42, 91, 80, { skinTone: '#c9966f', hairColor: '#1b1512', hairStyle: 'bun', beardStyle: 'full' }),
    mkPlayer('ind_shami', 'Mohammed Shami', 'M. Shami', 11, 'BOWL', 'RHB', 'SWING', 42, 93, 79, { skinTone: '#ba845d', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'full' }, { odiBowl: 95, testBowl: 92 }),
    mkPlayer('ind_siraj', 'Mohammed Siraj', 'M. Siraj', 73, 'BOWL', 'RHB', 'FAST', 40, 90, 81, { skinTone: '#ad774f', hairColor: '#161210', hairStyle: 'short', beardStyle: 'full' }, { testBowl: 91, odiBowl: 91 }),
    mkPlayer('ind_abhishek', 'Abhishek Sharma', 'A. Sharma', 4, 'ALL', 'LHB', 'LA_SPIN', 90, 68, 86, { skinTone: '#cfa077', hairColor: '#211916', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('ind_tilak', 'Tilak Varma', 'T. Varma', 9, 'BAT', 'LHB', 'OFF_SPIN', 88, 56, 87, { skinTone: '#b67f56', hairColor: '#181311', hairStyle: 'fade', beardStyle: 'stubble' }),
  ],
};

const AUSTRALIA: Team = {
  id: 'aus',
  name: 'Australia',
  shortCode: 'AUS',
  group: 'INTL',
  primaryColor: '#eab826',
  accentColor: '#0f5c35',
  homeStadiumId: 'mcg',
  players: [
    mkPlayer('aus_head', 'Travis Head', 'T. Head', 62, 'BAT', 'LHB', 'OFF_SPIN', 94, 58, 86, { skinTone: '#ecc4a0', hairColor: '#7a4f2b', hairStyle: 'short', beardStyle: 'mustache' }, { testBat: 89, odiBat: 92 }),
    mkPlayer('aus_marsh', 'Mitchell Marsh', 'M. Marsh', 8, 'ALL', 'RHB', 'MEDIUM', 90, 74, 84, { skinTone: '#e8bc96', hairColor: '#563922', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('aus_jfm', 'Jake Fraser-McGurk', 'J. McGurk', 23, 'BAT', 'RHB', 'NONE', 87, 38, 85, { skinTone: '#f0cbb0', hairColor: '#6b4d32', hairStyle: 'curly', beardStyle: 'none' }),
    mkPlayer('aus_smith', 'Steve Smith', 'S. Smith', 49, 'BAT', 'RHB', 'LEG_SPIN', 84, 48, 89, { skinTone: '#f0c7a5', hairColor: '#8d6e43', hairStyle: 'short', beardStyle: 'stubble' }, { testBat: 96, odiBat: 89 }),
    mkPlayer('aus_labuschagne', 'Marnus Labuschagne', 'M. Labuschagne', 33, 'BAT', 'RHB', 'LEG_SPIN', 80, 56, 90, { skinTone: '#ecc3a0', hairColor: '#6e5034', hairStyle: 'short', beardStyle: 'none' }, { testBat: 91, odiBat: 85 }),
    mkPlayer('aus_inglis', 'Josh Inglis', 'J. Inglis', 48, 'WK', 'RHB', 'NONE', 86, 35, 86, { skinTone: '#ecc29e', hairColor: '#4e3927', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('aus_maxwell', 'Glenn Maxwell', 'G. Maxwell', 32, 'ALL', 'RHB', 'OFF_SPIN', 91, 74, 94, { skinTone: '#ebbf9a', hairColor: '#5f4328', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('aus_green', 'Cameron Green', 'C. Green', 42, 'ALL', 'RHB', 'FAST', 85, 83, 88, { skinTone: '#f1c9a8', hairColor: '#8d6238', hairStyle: 'short', beardStyle: 'none' }),
    mkPlayer('aus_cummins', 'Pat Cummins', 'P. Cummins', 30, 'BOWL', 'RHB', 'FAST', 66, 94, 84, { skinTone: '#e8bd98', hairColor: '#443225', hairStyle: 'fade', beardStyle: 'stubble' }, { testBowl: 96 }),
    mkPlayer('aus_starc', 'Mitchell Starc', 'M. Starc', 56, 'BOWL', 'LHB', 'FAST', 62, 95, 80, { skinTone: '#efc6a4', hairColor: '#6b5137', hairStyle: 'short', beardStyle: 'stubble' }, { odiBowl: 96, testBowl: 93 }),
    mkPlayer('aus_hazlewood', 'Josh Hazlewood', 'J. Hazlewood', 38, 'BOWL', 'LHB', 'SWING', 44, 93, 81, { skinTone: '#f1c8a8', hairColor: '#7a5937', hairStyle: 'short', beardStyle: 'stubble' }, { testBowl: 95 }),
    mkPlayer('aus_zampa', 'Adam Zampa', 'A. Zampa', 88, 'BOWL', 'RHB', 'LEG_SPIN', 46, 92, 82, { skinTone: '#ecc29f', hairColor: '#4f3b2b', hairStyle: 'long', beardStyle: 'mustache', headband: true }),
  ],
};

const ENGLAND: Team = {
  id: 'eng',
  name: 'England',
  shortCode: 'ENG',
  group: 'INTL',
  primaryColor: '#c22234',
  accentColor: '#13284d',
  homeStadiumId: 'lords',
  players: [
    mkPlayer('eng_salt', 'Phil Salt', 'P. Salt', 61, 'WK', 'RHB', 'NONE', 91, 35, 86, { skinTone: '#f2ccb0', hairColor: '#765636', hairStyle: 'fade', beardStyle: 'stubble' }),
    mkPlayer('eng_duckett', 'Ben Duckett', 'B. Duckett', 17, 'BAT', 'LHB', 'NONE', 88, 35, 84, { skinTone: '#efc8aa', hairColor: '#5c412c', hairStyle: 'short', beardStyle: 'full' }, { testBat: 88, odiBat: 86 }),
    mkPlayer('eng_brook', 'Harry Brook', 'H. Brook', 88, 'BAT', 'RHB', 'MEDIUM', 92, 46, 89, { skinTone: '#f3cfb4', hairColor: '#8d653e', hairStyle: 'short', beardStyle: 'none' }, { testBat: 93, odiBat: 90 }),
    mkPlayer('eng_buttler', 'Jos Buttler', 'J. Buttler', 63, 'WK', 'RHB', 'NONE', 93, 35, 88, { skinTone: '#efc7a8', hairColor: '#5f4632', hairStyle: 'short', beardStyle: 'stubble' }, { odiBat: 91 }),
    mkPlayer('eng_root', 'Joe Root', 'J. Root', 66, 'BAT', 'RHB', 'OFF_SPIN', 85, 62, 89, { skinTone: '#f1cbad', hairColor: '#8a6740', hairStyle: 'short', beardStyle: 'stubble' }, { testBat: 97, odiBat: 92 }),
    mkPlayer('eng_stokes', 'Ben Stokes', 'B. Stokes', 55, 'ALL', 'LHB', 'FAST', 86, 84, 92, { skinTone: '#f2c7a4', hairColor: '#b35c2a', hairStyle: 'fade', beardStyle: 'full' }, { testBat: 89, testBowl: 88 }),
    mkPlayer('eng_jacks', 'Will Jacks', 'W. Jacks', 22, 'ALL', 'RHB', 'OFF_SPIN', 86, 70, 86, { skinTone: '#f0cab0', hairColor: '#5b422e', hairStyle: 'curly', beardStyle: 'none' }),
    mkPlayer('eng_curran', 'Sam Curran', 'S. Curran', 58, 'ALL', 'LHB', 'SWING', 78, 86, 86, { skinTone: '#f1cab0', hairColor: '#76583b', hairStyle: 'short', beardStyle: 'none' }),
    mkPlayer('eng_bethell', 'Jacob Bethell', 'J. Bethell', 82, 'ALL', 'LHB', 'LA_SPIN', 84, 68, 88, { skinTone: '#e8c09d', hairColor: '#69492f', hairStyle: 'curly', beardStyle: 'none' }),
    mkPlayer('eng_archer', 'Jofra Archer', 'J. Archer', 22, 'BOWL', 'RHB', 'FAST', 58, 94, 86, { skinTone: '#5a3a26', hairColor: '#171210', hairStyle: 'curly', beardStyle: 'stubble' }),
    mkPlayer('eng_rashid', 'Adil Rashid', 'A. Rashid', 95, 'BOWL', 'RHB', 'LEG_SPIN', 56, 92, 79, { skinTone: '#be8b62', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('eng_atkinson', 'Gus Atkinson', 'G. Atkinson', 37, 'BOWL', 'RHB', 'FAST', 60, 89, 80, { skinTone: '#f2ccb0', hairColor: '#5c412a', hairStyle: 'short', beardStyle: 'stubble' }, { testBowl: 90 }),
  ],
};

const SOUTH_AFRICA: Team = {
  id: 'rsa',
  name: 'South Africa',
  shortCode: 'RSA',
  group: 'INTL',
  primaryColor: '#0e6b3c',
  accentColor: '#f0b829',
  homeStadiumId: 'newlands',
  players: [
    mkPlayer('rsa_qdk', 'Quinton de Kock', 'Q. de Kock', 12, 'WK', 'LHB', 'NONE', 90, 35, 86, { skinTone: '#edc3a0', hairColor: '#6c4d32', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('rsa_markram', 'Aiden Markram', 'A. Markram', 4, 'BAT', 'RHB', 'OFF_SPIN', 90, 66, 91, { skinTone: '#ebbf9b', hairColor: '#523822', hairStyle: 'fade', beardStyle: 'stubble' }),
    mkPlayer('rsa_brevis', 'Dewald Brevis', 'D. Brevis', 17, 'BAT', 'RHB', 'LEG_SPIN', 86, 54, 86, { skinTone: '#f1c9a8', hairColor: '#7a5a3a', hairStyle: 'short', beardStyle: 'none' }),
    mkPlayer('rsa_miller', 'David Miller', 'D. Miller', 10, 'BAT', 'LHB', 'NONE', 91, 38, 92, { skinTone: '#ebbf9b', hairColor: '#4e3723', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('rsa_stubbs', 'Tristan Stubbs', 'T. Stubbs', 30, 'WK', 'RHB', 'OFF_SPIN', 89, 52, 90, { skinTone: '#f0c7a5', hairColor: '#5c422a', hairStyle: 'fade', beardStyle: 'none' }),
    mkPlayer('rsa_jansen', 'Marco Jansen', 'M. Jansen', 70, 'ALL', 'RHB', 'FAST', 76, 90, 84, { skinTone: '#efc6a6', hairColor: '#7b5838', hairStyle: 'short', beardStyle: 'none' }),
    mkPlayer('rsa_bavuma', 'Temba Bavuma', 'T. Bavuma', 11, 'BAT', 'RHB', 'NONE', 82, 35, 89, { skinTone: '#4d3221', hairColor: '#161110', hairStyle: 'bald', beardStyle: 'stubble' }, { testBat: 88, odiBat: 86 }),
    mkPlayer('rsa_maharaj', 'Keshav Maharaj', 'K. Maharaj', 16, 'BOWL', 'RHB', 'LA_SPIN', 62, 89, 80, { skinTone: '#b8825a', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'stubble' }, { testBowl: 92 }),
    mkPlayer('rsa_rabada', 'Kagiso Rabada', 'K. Rabada', 25, 'BOWL', 'LHB', 'FAST', 52, 95, 84, { skinTone: '#4f3322', hairColor: '#151110', hairStyle: 'fade', beardStyle: 'stubble' }, { testBowl: 96 }),
    mkPlayer('rsa_nortje', 'Anrich Nortje', 'A. Nortje', 20, 'BOWL', 'RHB', 'FAST', 42, 92, 78, { skinTone: '#efc7a8', hairColor: '#5a402a', hairStyle: 'short', beardStyle: 'mustache' }),
    mkPlayer('rsa_ngidi', 'Lungi Ngidi', 'L. Ngidi', 22, 'BOWL', 'RHB', 'FAST', 44, 88, 76, { skinTone: '#472e1e', hairColor: '#14100e', hairStyle: 'short', beardStyle: 'stubble' }),
  ],
};

const PAKISTAN: Team = {
  id: 'pak',
  name: 'Pakistan',
  shortCode: 'PAK',
  group: 'INTL',
  primaryColor: '#146638',
  accentColor: '#90d64f',
  homeStadiumId: 'gaddafi',
  players: [
    mkPlayer('pak_saim', 'Saim Ayub', 'S. Ayub', 63, 'ALL', 'LHB', 'OFF_SPIN', 87, 68, 84, { skinTone: '#be8960', hairColor: '#191412', hairStyle: 'fade', beardStyle: 'stubble' }),
    mkPlayer('pak_fakhar', 'Fakhar Zaman', 'F. Zaman', 39, 'BAT', 'LHB', 'NONE', 88, 40, 82, { skinTone: '#c39068', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('pak_babar', 'Babar Azam', 'B. Azam', 56, 'BAT', 'RHB', 'NONE', 91, 35, 86, { skinTone: '#c6936a', hairColor: '#191411', hairStyle: 'fade', beardStyle: 'full' }, { odiBat: 94, testBat: 89 }),
    mkPlayer('pak_rizwan', 'Mohammad Rizwan', 'M. Rizwan', 16, 'WK', 'RHB', 'NONE', 88, 35, 86, { skinTone: '#c8956d', hairColor: '#181311', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('pak_salman', 'Salman Ali Agha', 'S. Agha', 67, 'ALL', 'RHB', 'OFF_SPIN', 84, 72, 85, { skinTone: '#c18e67', hairColor: '#1c1714', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('pak_shadab', 'Shadab Khan', 'S. Khan', 7, 'ALL', 'RHB', 'LEG_SPIN', 78, 86, 92, { skinTone: '#c49068', hairColor: '#1b1512', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('pak_nawaz', 'Mohammad Nawaz', 'M. Nawaz', 21, 'ALL', 'LHB', 'LA_SPIN', 74, 83, 82, { skinTone: '#bf8b62', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('pak_shaheen', 'Shaheen Afridi', 'S. Afridi', 10, 'BOWL', 'LHB', 'FAST', 58, 94, 80, { skinTone: '#d4a680', hairColor: '#1d1613', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('pak_naseem', 'Naseem Shah', 'N. Shah', 71, 'BOWL', 'RHB', 'FAST', 48, 91, 81, { skinTone: '#d0a27d', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('pak_abrar', 'Abrar Ahmed', 'A. Ahmed', 40, 'BOWL', 'RHB', 'LEG_SPIN', 42, 89, 75, { skinTone: '#c5926a', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full', glasses: true }),
    mkPlayer('pak_faheem', 'Faheem Ashraf', 'F. Ashraf', 41, 'ALL', 'LHB', 'MEDIUM', 74, 82, 82, { skinTone: '#be8960', hairColor: '#171311', hairStyle: 'short', beardStyle: 'full' }),
  ],
};

const AFGHANISTAN: Team = {
  id: 'afg',
  name: 'Afghanistan',
  shortCode: 'AFG',
  group: 'INTL',
  primaryColor: '#0e4d92',
  accentColor: '#d12630',
  homeStadiumId: 'dubai',
  players: [
    mkPlayer('afg_gurbaz', 'Rahmanullah Gurbaz', 'R. Gurbaz', 21, 'WK', 'RHB', 'NONE', 90, 35, 86, { skinTone: '#cc9b72', hairColor: '#191411', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('afg_ibrahim', 'Ibrahim Zadran', 'I. Zadran', 18, 'BAT', 'RHB', 'NONE', 86, 35, 85, { skinTone: '#c9976f', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }, { odiBat: 90 }),
    mkPlayer('afg_azmat', 'Azmatullah Omarzai', 'A. Omarzai', 9, 'ALL', 'RHB', 'MEDIUM', 84, 86, 84, { skinTone: '#c5926b', hairColor: '#1a1412', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('afg_nabi', 'Mohammad Nabi', 'M. Nabi', 7, 'ALL', 'RHB', 'OFF_SPIN', 82, 85, 86, { skinTone: '#be8960', hairColor: '#25201d', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('afg_gulbadin', 'Gulbadin Naib', 'G. Naib', 14, 'ALL', 'RHB', 'FAST', 78, 82, 84, { skinTone: '#bf8b63', hairColor: '#1c1714', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('afg_darwish', 'Darwish Rasooli', 'D. Rasooli', 28, 'BAT', 'RHB', 'NONE', 80, 42, 82, { skinTone: '#c7956d', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('afg_rashid', 'Rashid Khan', 'R. Khan', 19, 'BOWL', 'RHB', 'LEG_SPIN', 76, 97, 90, { skinTone: '#c5926a', hairColor: '#181412', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('afg_noor', 'Noor Ahmad', 'N. Ahmad', 15, 'BOWL', 'RHB', 'LA_SPIN', 45, 92, 82, { skinTone: '#d1a27c', hairColor: '#1c1714', hairStyle: 'fade', beardStyle: 'stubble' }),
    mkPlayer('afg_farooqi', 'Fazalhaq Farooqi', 'F. Farooqi', 5, 'BOWL', 'RHB', 'SWING', 40, 91, 78, { skinTone: '#c7946c', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('afg_mujeeb', 'Mujeeb Ur Rahman', 'M. Rahman', 88, 'BOWL', 'RHB', 'OFF_SPIN', 46, 89, 77, { skinTone: '#c49068', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('afg_naveen', 'Naveen-ul-Haq', 'Naveen', 78, 'BOWL', 'RHB', 'MEDIUM', 44, 88, 79, { skinTone: '#c38f67', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
  ],
};

const NEW_ZEALAND: Team = {
  id: 'nzl',
  name: 'New Zealand',
  shortCode: 'NZL',
  group: 'INTL',
  primaryColor: '#1b2025',
  accentColor: '#77c7be',
  homeStadiumId: 'mcg',
  players: [
    mkPlayer('nzl_allen', 'Finn Allen', 'F. Allen', 16, 'WK', 'RHB', 'NONE', 88, 35, 86, { skinTone: '#f2ccb0', hairColor: '#5c412c', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('nzl_rachin', 'Rachin Ravindra', 'R. Ravindra', 8, 'ALL', 'LHB', 'LA_SPIN', 90, 74, 88, { skinTone: '#b8825a', hairColor: '#191412', hairStyle: 'curly', beardStyle: 'none' }, { odiBat: 93, testBat: 89 }),
    mkPlayer('nzl_conway', 'Devon Conway', 'D. Conway', 88, 'WK', 'LHB', 'NONE', 87, 35, 84, { skinTone: '#f0c7a8', hairColor: '#5f4632', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('nzl_phillips', 'Glenn Phillips', 'G. Phillips', 23, 'ALL', 'RHB', 'OFF_SPIN', 89, 70, 96, { skinTone: '#efc6a6', hairColor: '#6d4e34', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('nzl_chapman', 'Mark Chapman', 'M. Chapman', 80, 'BAT', 'LHB', 'LA_SPIN', 84, 52, 85, { skinTone: '#e8c29e', hairColor: '#251c17', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('nzl_santner', 'Mitchell Santner', 'M. Santner', 74, 'ALL', 'LHB', 'LA_SPIN', 78, 90, 88, { skinTone: '#f2ccb0', hairColor: '#6c5035', hairStyle: 'short', beardStyle: 'none', glasses: true }),
    mkPlayer('nzl_bracewell', 'Michael Bracewell', 'M. Bracewell', 4, 'ALL', 'LHB', 'OFF_SPIN', 80, 80, 85, { skinTone: '#f1c9a8', hairColor: '#614630', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('nzl_henry', 'Matt Henry', 'M. Henry', 21, 'BOWL', 'RHB', 'FAST', 52, 92, 82, { skinTone: '#efc6a4', hairColor: '#5c412b', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('nzl_ferguson', 'Lockie Ferguson', 'L. Ferguson', 69, 'BOWL', 'RHB', 'FAST', 44, 92, 80, { skinTone: '#edbf9a', hairColor: '#4c3624', hairStyle: 'fade', beardStyle: 'mustache' }),
    mkPlayer('nzl_jamieson', 'Kyle Jamieson', 'K. Jamieson', 12, 'BOWL', 'RHB', 'FAST', 60, 90, 80, { skinTone: '#f2ccb0', hairColor: '#785838', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('nzl_sodhi', 'Ish Sodhi', 'I. Sodhi', 61, 'BOWL', 'RHB', 'LEG_SPIN', 46, 87, 79, { skinTone: '#c39068', hairColor: '#1b1512', hairStyle: 'fade', beardStyle: 'full' }),
  ],
};

const WEST_INDIES: Team = {
  id: 'wi',
  name: 'West Indies',
  shortCode: 'WI',
  group: 'INTL',
  primaryColor: '#7a1f32',
  accentColor: '#e5b832',
  homeStadiumId: 'wankhede',
  players: [
    mkPlayer('wi_king', 'Brandon King', 'B. King', 53, 'BAT', 'RHB', 'NONE', 86, 35, 86, { skinTone: '#5a3a26', hairColor: '#14100e', hairStyle: 'fade', beardStyle: 'stubble' }),
    mkPlayer('wi_pooran', 'Nicholas Pooran', 'N. Pooran', 29, 'WK', 'LHB', 'NONE', 94, 35, 88, { skinTone: '#9b6c48', hairColor: '#171311', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('wi_hope', 'Shai Hope', 'S. Hope', 4, 'WK', 'RHB', 'NONE', 87, 35, 84, { skinTone: '#6c4730', hairColor: '#161210', hairStyle: 'short', beardStyle: 'stubble' }, { odiBat: 92 }),
    mkPlayer('wi_hetmyer', 'Shimron Hetmyer', 'S. Hetmyer', 2, 'BAT', 'LHB', 'NONE', 86, 35, 88, { skinTone: '#7d5438', hairColor: '#171210', hairStyle: 'spiky', beardStyle: 'stubble' }),
    mkPlayer('wi_powell', 'Rovman Powell', 'R. Powell', 52, 'BAT', 'RHB', 'MEDIUM', 89, 60, 88, { skinTone: '#4f3220', hairColor: '#130f0d', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('wi_russell', 'Andre Russell', 'A. Russell', 12, 'ALL', 'RHB', 'FAST', 92, 86, 88, { skinTone: '#623f29', hairColor: '#171311', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('wi_holder', 'Jason Holder', 'J. Holder', 98, 'ALL', 'RHB', 'FAST', 78, 86, 86, { skinTone: '#553724', hairColor: '#14100e', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('wi_hosein', 'Akeal Hosein', 'A. Hosein', 7, 'BOWL', 'LHB', 'LA_SPIN', 58, 90, 84, { skinTone: '#8d6040', hairColor: '#181412', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('wi_motie', 'Gudakesh Motie', 'G. Motie', 64, 'BOWL', 'LHB', 'LA_SPIN', 54, 88, 80, { skinTone: '#84593b', hairColor: '#161210', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('wi_alzarri', 'Alzarri Joseph', 'A. Joseph', 8, 'BOWL', 'RHB', 'FAST', 50, 89, 80, { skinTone: '#543523', hairColor: '#14100e', hairStyle: 'curly', beardStyle: 'stubble' }),
    mkPlayer('wi_shamar', 'Shamar Joseph', 'S. Joseph', 70, 'BOWL', 'LHB', 'FAST', 44, 90, 78, { skinTone: '#69442d', hairColor: '#151110', hairStyle: 'curly', beardStyle: 'none' }, { testBowl: 92 }),
  ],
};

const SRI_LANKA: Team = {
  id: 'sl',
  name: 'Sri Lanka',
  shortCode: 'SL',
  group: 'INTL',
  primaryColor: '#17387a',
  accentColor: '#e8c426',
  homeStadiumId: 'eden',
  players: [
    mkPlayer('sl_nissanka', 'Pathum Nissanka', 'P. Nissanka', 18, 'BAT', 'RHB', 'NONE', 88, 35, 86, { skinTone: '#a6704b', hairColor: '#161210', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('sl_mendis', 'Kusal Mendis', 'K. Mendis', 13, 'WK', 'RHB', 'NONE', 87, 35, 84, { skinTone: '#a36c48', hairColor: '#171210', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('sl_kamindu', 'Kamindu Mendis', 'Ka. Mendis', 21, 'ALL', 'LHB', 'OFF_SPIN', 88, 74, 88, { skinTone: '#a56f49', hairColor: '#181311', hairStyle: 'short', beardStyle: 'stubble' }, { testBat: 92 }),
    mkPlayer('sl_asalanka', 'Charith Asalanka', 'C. Asalanka', 72, 'BAT', 'LHB', 'OFF_SPIN', 87, 62, 86, { skinTone: '#9e6844', hairColor: '#161210', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('sl_shanaka', 'Dasun Shanaka', 'D. Shanaka', 7, 'ALL', 'RHB', 'MEDIUM', 84, 76, 86, { skinTone: '#96613e', hairColor: '#171210', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('sl_hasaranga', 'Wanindu Hasaranga', 'W. Hasaranga', 49, 'ALL', 'RHB', 'LEG_SPIN', 78, 94, 89, { skinTone: '#a36c47', hairColor: '#181311', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('sl_wellalage', 'Dunith Wellalage', 'D. Wellalage', 9, 'ALL', 'LHB', 'LA_SPIN', 74, 84, 85, { skinTone: '#ad7752', hairColor: '#191412', hairStyle: 'short', beardStyle: 'none' }),
    mkPlayer('sl_theekshana', 'Maheesh Theekshana', 'M. Theekshana', 61, 'BOWL', 'RHB', 'OFF_SPIN', 44, 90, 76, { skinTone: '#9f6a45', hairColor: '#171210', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('sl_pathirana', 'Matheesha Pathirana', 'M. Pathirana', 81, 'BOWL', 'RHB', 'FAST', 38, 93, 78, { skinTone: '#a46d48', hairColor: '#191412', hairStyle: 'curly', beardStyle: 'none' }),
    mkPlayer('sl_madushanka', 'Dilshan Madushanka', 'D. Madushanka', 98, 'BOWL', 'RHB', 'SWING', 40, 88, 77, { skinTone: '#9c6642', hairColor: '#161210', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('sl_asitha', 'Asitha Fernando', 'A. Fernando', 71, 'BOWL', 'RHB', 'FAST', 38, 86, 76, { skinTone: '#9a6541', hairColor: '#151110', hairStyle: 'short', beardStyle: 'full' }),
  ],
};

const BANGLADESH: Team = {
  id: 'ban',
  name: 'Bangladesh',
  shortCode: 'BAN',
  group: 'INTL',
  primaryColor: '#0e5a3b',
  accentColor: '#c92a34',
  homeStadiumId: 'eden',
  players: [
    mkPlayer('ban_tanzid', 'Tanzid Hasan', 'T. Hasan', 97, 'BAT', 'LHB', 'NONE', 82, 35, 82, { skinTone: '#b07b54', hairColor: '#181412', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('ban_litton', 'Litton Das', 'L. Das', 16, 'WK', 'RHB', 'NONE', 84, 35, 84, { skinTone: '#b8835c', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('ban_shanto', 'Najmul Shanto', 'N. Shanto', 99, 'BAT', 'LHB', 'OFF_SPIN', 84, 48, 84, { skinTone: '#b47f57', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('ban_hridoy', 'Towhid Hridoy', 'T. Hridoy', 77, 'BAT', 'RHB', 'NONE', 84, 40, 86, { skinTone: '#ac7650', hairColor: '#181311', hairStyle: 'fade', beardStyle: 'stubble' }),
    mkPlayer('ban_shakib', 'Shakib Al Hasan', 'Shakib', 75, 'ALL', 'LHB', 'LA_SPIN', 82, 87, 84, { skinTone: '#b58059', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('ban_jaker', 'Jaker Ali', 'J. Ali', 18, 'WK', 'RHB', 'NONE', 80, 35, 82, { skinTone: '#ae7952', hairColor: '#171210', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('ban_rishad', 'Rishad Hossain', 'R. Hossain', 22, 'BOWL', 'RHB', 'LEG_SPIN', 68, 87, 84, { skinTone: '#b27d55', hairColor: '#191412', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('ban_taskin', 'Taskin Ahmed', 'T. Ahmed', 3, 'BOWL', 'LHB', 'FAST', 44, 89, 80, { skinTone: '#bd8861', hairColor: '#1b1512', hairStyle: 'fade', beardStyle: 'full' }),
    mkPlayer('ban_fizz', 'Mustafizur Rahman', 'Mustafizur', 90, 'BOWL', 'LHB', 'SWING', 40, 91, 78, { skinTone: '#a9744d', hairColor: '#171311', hairStyle: 'short', beardStyle: 'stubble' }),
    mkPlayer('ban_shoriful', 'Shoriful Islam', 'S. Islam', 47, 'BOWL', 'LHB', 'FAST', 42, 85, 79, { skinTone: '#b07b54', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
    mkPlayer('ban_tanzim', 'Tanzim Sakib', 'T. Sakib', 41, 'BOWL', 'RHB', 'FAST', 52, 86, 82, { skinTone: '#b58058', hairColor: '#181412', hairStyle: 'short', beardStyle: 'stubble' }),
  ],
};

// ---- IPL 2026 & BBL STAR EXTRAS ----
const EXTRA_STARS: Record<string, Player> = {
  ind_dhoni: mkPlayer('ind_dhoni', 'MS Dhoni', 'MS Dhoni', 7, 'WK', 'RHB', 'NONE', 90, 35, 92, { skinTone: '#b07850', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_gaikwad: mkPlayer('ind_gaikwad', 'Ruturaj Gaikwad', 'R. Gaikwad', 31, 'BAT', 'RHB', 'NONE', 90, 35, 86, { skinTone: '#b68058', hairColor: '#191411', hairStyle: 'fade', beardStyle: 'full' }),
  ind_rinku: mkPlayer('ind_rinku', 'Rinku Singh', 'R. Singh', 35, 'BAT', 'LHB', 'NONE', 89, 38, 90, { skinTone: '#c18d65', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_patidar: mkPlayer('ind_patidar', 'Rajat Patidar', 'R. Patidar', 97, 'BAT', 'RHB', 'NONE', 89, 36, 86, { skinTone: '#c48f67', hairColor: '#1b1512', hairStyle: 'fade', beardStyle: 'full' }),
  ind_bhuvi: mkPlayer('ind_bhuvi', 'Bhuvneshwar Kumar', 'B. Kumar', 15, 'BOWL', 'RHB', 'SWING', 48, 89, 80, { skinTone: '#c6936a', hairColor: '#191412', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_samson: mkPlayer('ind_samson', 'Sanju Samson', 'S. Samson', 9, 'WK', 'RHB', 'NONE', 90, 35, 87, { skinTone: '#a8704a', hairColor: '#171210', hairStyle: 'short', beardStyle: 'full' }),
  ind_kishan: mkPlayer('ind_kishan', 'Ishan Kishan', 'I. Kishan', 32, 'WK', 'LHB', 'NONE', 89, 35, 85, { skinTone: '#c48f67', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_varun: mkPlayer('ind_varun', 'Varun Chakaravarthy', 'V. Chakaravarthy', 29, 'BOWL', 'RHB', 'LEG_SPIN', 40, 93, 78, { skinTone: '#9e6944', hairColor: '#161210', hairStyle: 'short', beardStyle: 'full' }),
  ind_dube: mkPlayer('ind_dube', 'Shivam Dube', 'S. Dube', 25, 'ALL', 'LHB', 'MEDIUM', 88, 66, 78, { skinTone: '#c58f67', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'full' }),
  ind_krunal: mkPlayer('ind_krunal', 'Krunal Pandya', 'K. Pandya', 24, 'ALL', 'LHB', 'LA_SPIN', 78, 83, 86, { skinTone: '#a5724c', hairColor: '#1b1512', hairStyle: 'fade', beardStyle: 'full' }),
  ind_jitesh: mkPlayer('ind_jitesh', 'Jitesh Sharma', 'J. Sharma', 99, 'WK', 'RHB', 'NONE', 84, 35, 85, { skinTone: '#bd8760', hairColor: '#191412', hairStyle: 'fade', beardStyle: 'full' }),
  ind_venky: mkPlayer('ind_venky', 'Venkatesh Iyer', 'V. Iyer', 25, 'ALL', 'LHB', 'MEDIUM', 87, 64, 83, { skinTone: '#ba835a', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_padikkal: mkPlayer('ind_padikkal', 'Devdutt Padikkal', 'D. Padikkal', 37, 'BAT', 'LHB', 'NONE', 84, 35, 82, { skinTone: '#c48f67', hairColor: '#181311', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_yashdayal: mkPlayer('ind_yashdayal', 'Yash Dayal', 'Y. Dayal', 13, 'BOWL', 'LHB', 'SWING', 40, 86, 79, { skinTone: '#bf8b62', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
  aus_david: mkPlayer('aus_david', 'Tim David', 'T. David', 85, 'BAT', 'RHB', 'OFF_SPIN', 89, 50, 88, { skinTone: '#eac09d', hairColor: '#563c26', hairStyle: 'short', beardStyle: 'stubble' }),
  wi_shepherd: mkPlayer('wi_shepherd', 'Romario Shepherd', 'R. Shepherd', 16, 'ALL', 'RHB', 'FAST', 82, 83, 83, { skinTone: '#5d3b26', hairColor: '#151110', hairStyle: 'fade', beardStyle: 'full' }),
  nzl_boult: mkPlayer('nzl_boult', 'Trent Boult', 'T. Boult', 18, 'BOWL', 'RHB', 'SWING', 46, 93, 84, { skinTone: '#efc7a6', hairColor: '#694e34', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_dchahar: mkPlayer('ind_dchahar', 'Deepak Chahar', 'D. Chahar', 90, 'BOWL', 'RHB', 'SWING', 58, 86, 79, { skinTone: '#c8956e', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_shardul: mkPlayer('ind_shardul', 'Shardul Thakur', 'S. Thakur', 54, 'ALL', 'RHB', 'MEDIUM', 68, 84, 81, { skinTone: '#be8960', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'full' }),
  wi_narine: mkPlayer('wi_narine', 'Sunil Narine', 'S. Narine', 74, 'ALL', 'LHB', 'OFF_SPIN', 84, 94, 82, { skinTone: '#a0704c', hairColor: '#181412', hairStyle: 'spiky', beardStyle: 'stubble' }),
  ind_rahane: mkPlayer('ind_rahane', 'Ajinkya Rahane', 'A. Rahane', 27, 'BAT', 'RHB', 'NONE', 86, 35, 87, { skinTone: '#c58f65', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_harshit: mkPlayer('ind_harshit', 'Harshit Rana', 'H. Rana', 22, 'BOWL', 'RHB', 'FAST', 52, 88, 80, { skinTone: '#c28c64', hairColor: '#1a1512', hairStyle: 'fade', beardStyle: 'full' }),
  ind_ramandeep: mkPlayer('ind_ramandeep', 'Ramandeep Singh', 'Ra. Singh', 19, 'ALL', 'RHB', 'MEDIUM', 80, 74, 90, { skinTone: '#c6936a', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'full' }),
  rsa_klaasen: mkPlayer('rsa_klaasen', 'Heinrich Klaasen', 'H. Klaasen', 45, 'WK', 'RHB', 'NONE', 94, 35, 87, { skinTone: '#efc7a8', hairColor: '#7a5937', hairStyle: 'short', beardStyle: 'full' }),
  ind_nitish: mkPlayer('ind_nitish', 'Nitish Kumar Reddy', 'N. Reddy', 88, 'ALL', 'RHB', 'MEDIUM', 86, 76, 86, { skinTone: '#b68058', hairColor: '#181311', hairStyle: 'fade', beardStyle: 'stubble' }),
  eng_livingstone: mkPlayer('eng_livingstone', 'Liam Livingstone', 'L. Livingstone', 23, 'ALL', 'RHB', 'LEG_SPIN', 88, 72, 88, { skinTone: '#f1c9a8', hairColor: '#6d4e34', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_harshal: mkPlayer('ind_harshal', 'Harshal Patel', 'H. Patel', 36, 'BOWL', 'RHB', 'MEDIUM', 56, 89, 80, { skinTone: '#b9835c', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'full' }),
  ind_parag: mkPlayer('ind_parag', 'Riyan Parag', 'R. Parag', 5, 'ALL', 'RHB', 'LEG_SPIN', 87, 68, 87, { skinTone: '#c5926a', hairColor: '#1b1512', hairStyle: 'curly', beardStyle: 'stubble' }),
  ind_jurel: mkPlayer('ind_jurel', 'Dhruv Jurel', 'D. Jurel', 21, 'WK', 'RHB', 'NONE', 84, 35, 86, { skinTone: '#c18e67', hairColor: '#191411', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_bishnoi: mkPlayer('ind_bishnoi', 'Ravi Bishnoi', 'R. Bishnoi', 56, 'BOWL', 'RHB', 'LEG_SPIN', 45, 91, 88, { skinTone: '#c8956d', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'none' }),
  ind_sandeep: mkPlayer('ind_sandeep', 'Sandeep Sharma', 'S. Sharma', 52, 'BOWL', 'RHB', 'SWING', 42, 87, 79, { skinTone: '#c48f67', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'full' }),
  ind_natarajan: mkPlayer('ind_natarajan', 'T Natarajan', 'T. Natarajan', 44, 'BOWL', 'LHB', 'SWING', 38, 88, 78, { skinTone: '#9e6944', hairColor: '#161210', hairStyle: 'short', beardStyle: 'full' }),
  ind_prabhsimran: mkPlayer('ind_prabhsimran', 'Prabhsimran Singh', 'P. Singh', 84, 'WK', 'RHB', 'NONE', 85, 35, 82, { skinTone: '#c9966f', hairColor: '#1a1512', hairStyle: 'fade', beardStyle: 'full' }),
  aus_stoinis: mkPlayer('aus_stoinis', 'Marcus Stoinis', 'M. Stoinis', 17, 'ALL', 'RHB', 'MEDIUM', 88, 80, 86, { skinTone: '#e8bc96', hairColor: '#4c3624', hairStyle: 'short', beardStyle: 'full' }),
  ind_chahal: mkPlayer('ind_chahal', 'Yuzvendra Chahal', 'Y. Chahal', 3, 'BOWL', 'RHB', 'LEG_SPIN', 40, 92, 77, { skinTone: '#c6936a', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'stubble' }),
  aus_warner: mkPlayer('aus_warner', 'David Warner', 'D. Warner', 31, 'BAT', 'LHB', 'NONE', 88, 35, 90, { skinTone: '#f0c7a5', hairColor: '#765636', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_shashank: mkPlayer('ind_shashank', 'Shashank Singh', 'Sh. Singh', 19, 'BAT', 'RHB', 'MEDIUM', 86, 56, 84, { skinTone: '#c18e67', hairColor: '#191411', hairStyle: 'short', beardStyle: 'full' }),
  ind_sudharsan: mkPlayer('ind_sudharsan', 'Sai Sudharsan', 'S. Sudharsan', 23, 'BAT', 'LHB', 'LEG_SPIN', 90, 44, 86, { skinTone: '#b07a52', hairColor: '#171210', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_tewatia: mkPlayer('ind_tewatia', 'Rahul Tewatia', 'R. Tewatia', 14, 'ALL', 'LHB', 'LEG_SPIN', 82, 74, 82, { skinTone: '#c58f65', hairColor: '#1b1512', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_sundar: mkPlayer('ind_sundar', 'Washington Sundar', 'W. Sundar', 5, 'ALL', 'LHB', 'OFF_SPIN', 80, 86, 84, { skinTone: '#a8704a', hairColor: '#171210', hairStyle: 'short', beardStyle: 'stubble' }),
  ind_prasidh: mkPlayer('ind_prasidh', 'Prasidh Krishna', 'P. Krishna', 24, 'BOWL', 'RHB', 'FAST', 40, 88, 79, { skinTone: '#ae7850', hairColor: '#181311', hairStyle: 'short', beardStyle: 'full' }),
  ind_badoni: mkPlayer('ind_badoni', 'Ayush Badoni', 'A. Badoni', 3, 'BAT', 'RHB', 'OFF_SPIN', 84, 52, 85, { skinTone: '#c8956d', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'none' }),
  ind_mayank: mkPlayer('ind_mayank', 'Mayank Yadav', 'M. Yadav', 81, 'BOWL', 'RHB', 'FAST', 40, 91, 79, { skinTone: '#c28c64', hairColor: '#1a1512', hairStyle: 'fade', beardStyle: 'stubble' }),
  ind_avesh: mkPlayer('ind_avesh', 'Avesh Khan', 'A. Khan', 65, 'BOWL', 'RHB', 'FAST', 42, 87, 78, { skinTone: '#bc8860', hairColor: '#1a1412', hairStyle: 'short', beardStyle: 'full' }),
  ind_ashutosh: mkPlayer('ind_ashutosh', 'Ashutosh Sharma', 'A. Sharma', 77, 'BAT', 'RHB', 'NONE', 85, 38, 84, { skinTone: '#c18e67', hairColor: '#191412', hairStyle: 'short', beardStyle: 'full' }),
  ind_khaleel: mkPlayer('ind_khaleel', 'Khaleel Ahmed', 'K. Ahmed', 71, 'BOWL', 'RHB', 'SWING', 38, 87, 78, { skinTone: '#bc8860', hairColor: '#1a1512', hairStyle: 'short', beardStyle: 'full' }),
  aus_ellis: mkPlayer('aus_ellis', 'Nathan Ellis', 'N. Ellis', 12, 'BOWL', 'RHB', 'FAST', 44, 88, 82, { skinTone: '#f1c9a8', hairColor: '#6d4e34', hairStyle: 'short', beardStyle: 'stubble' }),
};

const ALL_INTL_MAP: Record<string, Player> = Object.fromEntries([
  ...INDIA.players.map((p) => [p.id, p]),
  ...AUSTRALIA.players.map((p) => [p.id, p]),
  ...ENGLAND.players.map((p) => [p.id, p]),
  ...SOUTH_AFRICA.players.map((p) => [p.id, p]),
  ...PAKISTAN.players.map((p) => [p.id, p]),
  ...AFGHANISTAN.players.map((p) => [p.id, p]),
  ...NEW_ZEALAND.players.map((p) => [p.id, p]),
  ...WEST_INDIES.players.map((p) => [p.id, p]),
  ...SRI_LANKA.players.map((p) => [p.id, p]),
  ...BANGLADESH.players.map((p) => [p.id, p]),
  ...Object.entries(EXTRA_STARS),
]);

const pick = (...ids: string[]): Player[] =>
  ids.map((id) => ALL_INTL_MAP[id]).filter(Boolean);

// ---- ALL 10 IPL 2026 FRANCHISES ----
const IPL_TEAMS: Team[] = [
  {
    id: 'ipl_rcb',
    name: 'Royal Challengers Bengaluru',
    shortCode: 'RCB',
    group: 'IPL',
    primaryColor: '#b51e28',
    accentColor: '#181c24',
    homeStadiumId: 'chinnaswamy',
    players: pick('ind_kohli', 'eng_salt', 'ind_patidar', 'ind_padikkal', 'ind_venky', 'ind_jitesh', 'ind_krunal', 'aus_david', 'wi_shepherd', 'eng_bethell', 'aus_hazlewood', 'ind_bhuvi', 'ind_yashdayal'),
  },
  {
    id: 'ipl_mi',
    name: 'Mumbai Indians',
    shortCode: 'MI',
    group: 'IPL',
    primaryColor: '#0e4c9c',
    accentColor: '#e5b12d',
    homeStadiumId: 'wankhede',
    players: pick('ind_rohit', 'rsa_qdk', 'ind_sky', 'ind_tilak', 'ind_hardik', 'eng_jacks', 'nzl_santner', 'ind_shardul', 'ind_dchahar', 'nzl_boult', 'ind_bumrah'),
  },
  {
    id: 'ipl_csk',
    name: 'Chennai Super Kings',
    shortCode: 'CSK',
    group: 'IPL',
    primaryColor: '#e8b617',
    accentColor: '#0f4c81',
    homeStadiumId: 'eden',
    players: pick('ind_gaikwad', 'ind_samson', 'ind_dube', 'rsa_brevis', 'ind_dhoni', 'afg_noor', 'wi_hosein', 'aus_ellis', 'nzl_henry', 'ind_khaleel', 'ind_ramandeep'),
  },
  {
    id: 'ipl_kkr',
    name: 'Kolkata Knight Riders',
    shortCode: 'KKR',
    group: 'IPL',
    primaryColor: '#3a225d',
    accentColor: '#d9b343',
    homeStadiumId: 'eden',
    players: pick('ind_rahane', 'wi_narine', 'nzl_allen', 'nzl_rachin', 'aus_green', 'ind_rinku', 'wi_powell', 'ind_ramandeep', 'ind_varun', 'sl_pathirana', 'ind_harshit', 'ban_fizz'),
  },
  {
    id: 'ipl_srh',
    name: 'Sunrisers Hyderabad',
    shortCode: 'SRH',
    group: 'IPL',
    primaryColor: '#e25c1d',
    accentColor: '#19191b',
    homeStadiumId: 'wankhede',
    players: pick('aus_head', 'ind_abhishek', 'ind_kishan', 'rsa_klaasen', 'ind_nitish', 'eng_livingstone', 'sl_kamindu', 'aus_cummins', 'ind_harshal', 'ind_sandeep', 'ind_natarajan'),
  },
  {
    id: 'ipl_rr',
    name: 'Rajasthan Royals',
    shortCode: 'RR',
    group: 'IPL',
    primaryColor: '#c41e7e',
    accentColor: '#16357a',
    homeStadiumId: 'wankhede',
    players: pick('ind_jaiswal', 'ind_parag', 'ind_jurel', 'wi_hetmyer', 'ind_jadeja', 'eng_curran', 'eng_archer', 'ind_bishnoi', 'ind_sandeep', 'ind_khaleel', 'ind_yashdayal'),
  },
  {
    id: 'ipl_dc',
    name: 'Delhi Capitals',
    shortCode: 'DC',
    group: 'IPL',
    primaryColor: '#17479e',
    accentColor: '#d71920',
    homeStadiumId: 'chinnaswamy',
    players: pick('ind_rahul', 'eng_duckett', 'sl_nissanka', 'rsa_stubbs', 'rsa_miller', 'ind_ashutosh', 'ind_axar', 'aus_starc', 'ind_kuldeep', 'rsa_ngidi', 'nzl_jamieson', 'ind_natarajan'),
  },
  {
    id: 'ipl_pbks',
    name: 'Punjab Kings',
    shortCode: 'PBKS',
    group: 'IPL',
    primaryColor: '#c9232c',
    accentColor: '#e3c471',
    homeStadiumId: 'mcg',
    players: pick('ind_prabhsimran', 'aus_warner', 'ind_iyer', 'ind_shashank', 'aus_stoinis', 'rsa_jansen', 'afg_azmat', 'ind_arshdeep', 'ind_chahal', 'nzl_ferguson', 'ind_harshal'),
  },
  {
    id: 'ipl_gt',
    name: 'Gujarat Titans',
    shortCode: 'GT',
    group: 'IPL',
    primaryColor: '#1d2f4d',
    accentColor: '#d0ad58',
    homeStadiumId: 'wankhede',
    players: pick('ind_gill', 'ind_sudharsan', 'eng_buttler', 'nzl_phillips', 'ind_tewatia', 'ind_sundar', 'wi_holder', 'afg_rashid', 'rsa_rabada', 'ind_siraj', 'ind_prasidh'),
  },
  {
    id: 'ipl_lsg',
    name: 'Lucknow Super Giants',
    shortCode: 'LSG',
    group: 'IPL',
    primaryColor: '#0057a8',
    accentColor: '#f37021',
    homeStadiumId: 'eden',
    players: pick('aus_marsh', 'rsa_markram', 'wi_pooran', 'ind_pant', 'aus_inglis', 'ind_badoni', 'sl_hasaranga', 'ind_shami', 'rsa_nortje', 'ind_mayank', 'ind_avesh', 'ind_bishnoi'),
  },
];

// ---- BBL CLUBS ----
const BBL_TEAMS: Team[] = [
  {
    id: 'bbl_stars',
    name: 'Melbourne Stars',
    shortCode: 'STA',
    group: 'BBL',
    primaryColor: '#157d3e',
    accentColor: '#111613',
    homeStadiumId: 'mcg',
    players: pick('aus_maxwell', 'aus_marsh', 'aus_zampa', 'eng_duckett', 'pak_salman', 'nzl_phillips', 'aus_cummins', 'wi_powell', 'rsa_miller', 'aus_hazlewood', 'aus_inglis'),
  },
  {
    id: 'bbl_scorchers',
    name: 'Perth Scorchers',
    shortCode: 'SCO',
    group: 'BBL',
    primaryColor: '#d9581a',
    accentColor: '#161618',
    homeStadiumId: 'mcg',
    players: pick('aus_inglis', 'aus_marsh', 'nzl_allen', 'aus_starc', 'aus_hazlewood', 'eng_jacks', 'aus_jfm', 'rsa_nortje', 'aus_green', 'sl_mendis', 'aus_labuschagne'),
  },
  {
    id: 'bbl_sixers',
    name: 'Sydney Sixers',
    shortCode: 'SIX',
    group: 'BBL',
    primaryColor: '#c92d72',
    accentColor: '#1c1824',
    homeStadiumId: 'mcg',
    players: pick('aus_smith', 'eng_salt', 'wi_hosein', 'nzl_conway', 'aus_labuschagne', 'aus_zampa', 'eng_curran', 'aus_starc', 'rsa_jansen', 'aus_jfm', 'aus_maxwell'),
  },
  {
    id: 'bbl_heat',
    name: 'Brisbane Heat',
    shortCode: 'HEA',
    group: 'BBL',
    primaryColor: '#0e7c85',
    accentColor: '#141c1d',
    homeStadiumId: 'mcg',
    players: pick('aus_labuschagne', 'aus_jfm', 'aus_head', 'nzl_santner', 'eng_brook', 'wi_hetmyer', 'pak_shaheen', 'aus_hazlewood', 'aus_cummins', 'rsa_ngidi', 'aus_zampa'),
  },
];

export const BUILT_IN_TEAMS: Team[] = [
  INDIA,
  AUSTRALIA,
  ENGLAND,
  SOUTH_AFRICA,
  PAKISTAN,
  AFGHANISTAN,
  NEW_ZEALAND,
  WEST_INDIES,
  SRI_LANKA,
  BANGLADESH,
  ...IPL_TEAMS,
  ...BBL_TEAMS,
];

export function getRatingKey(format: MatchFormat): 't20' | 'odi' | 'test' {
  if (format === 'TEST') return 'test';
  if (format === 'ODI') return 'odi';
  return 't20';
}

export function getStadiumById(id: string): Stadium {
  return STADIUMS.find((s) => s.id === id) ?? STADIUMS[0];
}

export function getTeamById(id: string, customTeams: Team[] = []): Team {
  return (
    customTeams.find((t) => t.id === id) ??
    BUILT_IN_TEAMS.find((t) => t.id === id) ??
    BUILT_IN_TEAMS[0]
  );
}

export function getFormatDefaults(format: MatchFormat): { overs: number; wickets: number } {
  switch (format) {
    case 'T20':
    case 'IPL':
    case 'BBL':
      return { overs: 5, wickets: 10 };
    case 'ODI':
      return { overs: 10, wickets: 10 };
    case 'TEST':
      return { overs: 15, wickets: 10 };
  }
}

export const WEATHER_LABELS: Record<string, { label: string; desc: string }> = {
  SUNNY: { label: 'Sunny', desc: 'True bounce, crisp fast outfield' },
  OVERCAST: { label: 'Overcast', desc: 'Heavy cloud cover boosts ball swing' },
  DUSK_DEW: { label: 'Evening Dew', desc: 'Ball skids onto bat, slick outfield' },
  DRIZZLE: { label: 'Light Drizzle', desc: 'Slippery catches & slower outfield' },
  WINDY: { label: 'Windy', desc: 'Crosswind bends aerial shots & swing' },
};

export const PITCH_LABELS: Record<string, { label: string; desc: string }> = {
  BALANCED: { label: 'Balanced', desc: 'Fair contest for bat and ball' },
  GREEN: { label: 'Green Seam', desc: 'Extra seam movement and carry' },
  DUSTY: { label: 'Dusty Turner', desc: 'Sharp spin turn & lower bounce' },
  HARD: { label: 'Hard Road', desc: 'Fast even bounce for big hitting' },
  CRACKED: { label: 'Cracked Day 5', desc: 'Variable bounce and sharp turn' },
};

import type {
  CareerState,
  LeaderboardEntry,
  MatchFormat,
  Team,
  TournamentState,
} from './types';
import {
  auth,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '../firebase';

const KEYS = {
  CAREER: 'creasestar_career_v1',
  CUSTOM_TEAMS: 'creasestar_custom_teams_v1',
  TOURNAMENTS: 'creasestar_tournaments_v1',
  LOCAL_LB: 'creasestar_leaderboard_v1',
  MUTED: 'creasestar_muted_v1',
};

export const DEFAULT_CAREER: CareerState = {
  playerName: 'Alex Striker',
  rank: 'Rookie',
  xp: 0,
  matchesPlayed: 0,
  wins: 0,
  runs: 0,
  wickets: 0,
  highScore: 0,
  fours: 0,
  sixes: 0,
  trophies: [],
  minigameBest: {
    TARGET_HIT: 0,
    SIX_STREAK: 0,
    YORKER_DEFENSE: 0,
  },
};

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'seed_1', playerName: 'R. Sharma Fan', teamCode: 'IND', format: 'T20', score: 118, wickets: 2, strikeRate: 236, label: 'MCG · 5 overs', createdAt: 1767000000000, source: 'local' },
  { id: 'seed_2', playerName: 'Baggy Green XI', teamCode: 'AUS', format: 'ODI', score: 184, wickets: 4, strikeRate: 184, label: 'Wankhede · 10 overs', createdAt: 1766900000000, source: 'local' },
  { id: 'seed_3', playerName: 'Lord’s Classic', teamCode: 'ENG', format: 'TEST', score: 212, wickets: 5, strikeRate: 141, label: 'Lord’s · 15 overs', createdAt: 1766800000000, source: 'local' },
  { id: 'seed_4', playerName: 'Chinnaswamy King', teamCode: 'RCB', format: 'IPL', score: 129, wickets: 1, strikeRate: 258, label: 'Bengaluru · 5 overs', createdAt: 1766700000000, source: 'local' },
  { id: 'seed_5', playerName: 'Rashid Spinners', teamCode: 'AFG', format: 'T20', score: 102, wickets: 3, strikeRate: 204, label: 'Dubai · 5 overs', createdAt: 1766600000000, source: 'local' },
  { id: 'seed_6', playerName: 'Proteas Fire', teamCode: 'RSA', format: 'BBL', score: 96, wickets: 2, strikeRate: 192, label: 'MCG · 5 overs', createdAt: 1766500000000, source: 'local' },
];

export function loadLocalCareer(): CareerState {
  try {
    const raw = localStorage.getItem(KEYS.CAREER);
    if (!raw) return { ...DEFAULT_CAREER };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_CAREER };
    }
    const num = (v: unknown, fb = 0) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : fb);
    const validRanks: CareerState['rank'][] = ['Rookie', 'Club Pro', 'Domestic Star', 'International', 'World Legend'];
    const matchesPlayed = Math.round(num(parsed.matchesPlayed));
    return {
      ...DEFAULT_CAREER,
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName.trim().slice(0, 40) || DEFAULT_CAREER.playerName : DEFAULT_CAREER.playerName,
      rank: validRanks.includes(parsed.rank) ? parsed.rank : DEFAULT_CAREER.rank,
      xp: Math.round(num(parsed.xp)),
      matchesPlayed,
      wins: Math.min(matchesPlayed, Math.round(num(parsed.wins))),
      runs: Math.round(num(parsed.runs)),
      wickets: Math.round(num(parsed.wickets)),
      highScore: Math.min(5000, Math.round(num(parsed.highScore))),
      fours: Math.round(num(parsed.fours)),
      sixes: Math.round(num(parsed.sixes)),
      trophies: Array.isArray(parsed.trophies) ? parsed.trophies.slice(0, 40).map((t: unknown) => String(t).slice(0, 60)) : [],
      minigameBest: {
        TARGET_HIT: Math.round(num(parsed.minigameBest?.TARGET_HIT)),
        SIX_STREAK: Math.round(num(parsed.minigameBest?.SIX_STREAK)),
        YORKER_DEFENSE: Math.round(num(parsed.minigameBest?.YORKER_DEFENSE)),
      },
    };
  } catch {
    return { ...DEFAULT_CAREER };
  }
}

export function saveLocalCareer(career: CareerState): void {
  try {
    localStorage.setItem(KEYS.CAREER, JSON.stringify(career));
  } catch {
    // ignore storage quota errors
  }
}

export async function syncCareerToCloud(career: CareerState): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}/career`;
  try {
    const payload = {
      ownerId: user.uid,
      playerName: career.playerName.trim().slice(0, 40) || 'Player',
      rank: career.rank,
      xp: Math.max(0, Math.min(10000000, Math.round(career.xp))),
      matchesPlayed: Math.max(0, Math.round(career.matchesPlayed)),
      wins: Math.max(0, Math.min(Math.round(career.matchesPlayed), Math.round(career.wins))),
      runs: Math.max(0, Math.round(career.runs)),
      wickets: Math.max(0, Math.round(career.wickets)),
      highScore: Math.max(0, Math.min(5000, Math.round(career.highScore))),
      trophies: career.trophies.slice(0, 40).map((t) => String(t).slice(0, 60)),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, path, 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/main`);
  }
}

export async function loadCareerFromCloud(): Promise<CareerState | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const path = `users/${user.uid}/career/main`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'career', 'main'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ...DEFAULT_CAREER,
      playerName: String(d.playerName ?? DEFAULT_CAREER.playerName),
      rank: d.rank ?? DEFAULT_CAREER.rank,
      xp: Number(d.xp ?? 0),
      matchesPlayed: Number(d.matchesPlayed ?? 0),
      wins: Number(d.wins ?? 0),
      runs: Number(d.runs ?? 0),
      wickets: Number(d.wickets ?? 0),
      highScore: Number(d.highScore ?? 0),
      trophies: Array.isArray(d.trophies) ? d.trophies.map(String) : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function loadLocalCustomTeams(): Team[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_TEAMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t): t is Team =>
        Boolean(t && typeof t === 'object' && typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.players) && t.players.length > 0)
    );
  } catch {
    return [];
  }
}

export function saveLocalCustomTeams(teams: Team[]): void {
  try {
    localStorage.setItem(KEYS.CUSTOM_TEAMS, JSON.stringify(teams));
  } catch {
    // ignore
  }
}

export async function saveCustomTeamToCloud(team: Team): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const cleanId = team.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `customTeams/${cleanId}`;
  try {
    const shortCode =
      team.shortCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CTM';
    const docRef = doc(db, 'customTeams', cleanId);
    const existingSnap = await getDoc(docRef);
    const base = {
      ownerId: user.uid,
      name: team.name.trim().slice(0, 40) || 'Custom XI',
      shortCode: shortCode.length < 2 ? `${shortCode}X` : shortCode,
      primaryColor: /^#[0-9a-fA-F]{3,8}$/.test(team.primaryColor) ? team.primaryColor : '#1357b8',
      accentColor: /^#[0-9a-fA-F]{3,8}$/.test(team.accentColor) ? team.accentColor : '#d4a024',
      homeStadiumId: team.homeStadiumId.slice(0, 40) || 'mcg',
      players: team.players.slice(0, 16),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await setDoc(docRef, { ...base, createdAt: existingSnap.data().createdAt });
    } else {
      await setDoc(docRef, { ...base, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomTeamFromCloud(teamId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const cleanId = teamId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await deleteDoc(doc(db, 'customTeams', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customTeams/${cleanId}`);
  }
}

export async function loadCustomTeamsFromCloud(): Promise<Team[]> {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const q = query(
      collection(db, 'customTeams'),
      where('ownerId', '==', user.uid),
      limit(20)
    );
    const snaps = await getDocs(q);
    return snaps.docs.map((s) => {
      const d = s.data();
      return {
        id: s.id,
        name: String(d.name),
        shortCode: String(d.shortCode),
        group: 'CUSTOM',
        primaryColor: String(d.primaryColor),
        accentColor: String(d.accentColor),
        homeStadiumId: String(d.homeStadiumId),
        isCustom: true,
        players: Array.isArray(d.players) ? d.players : [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customTeams');
  }
}

export function loadLocalTournaments(): TournamentState[] {
  try {
    const raw = localStorage.getItem(KEYS.TOURNAMENTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalTournaments(items: TournamentState[]): void {
  try {
    localStorage.setItem(KEYS.TOURNAMENTS, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.LOCAL_LB);
    if (!raw) return [...SEED_LEADERBOARD];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...SEED_LEADERBOARD];
    const valid = parsed.filter(
      (e): e is LeaderboardEntry =>
        Boolean(e && typeof e === 'object' && typeof e.id === 'string' && typeof e.playerName === 'string' && Number.isFinite(Number(e.score)))
    );
    return valid.length > 0 ? valid : [...SEED_LEADERBOARD];
  } catch {
    return [...SEED_LEADERBOARD];
  }
}

export function saveLocalLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id' | 'createdAt' | 'source'>): LeaderboardEntry {
  const created: LeaderboardEntry = {
    ...entry,
    id: `lb_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    createdAt: Date.now(),
    source: 'local',
  };
  const current = loadLocalLeaderboard();
  const next = [created, ...current].sort((a, b) => b.score - a.score).slice(0, 60);
  try {
    localStorage.setItem(KEYS.LOCAL_LB, JSON.stringify(next));
  } catch {
    // ignore
  }
  return created;
}

export async function fetchCloudLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('visibility', '==', 'public'),
      orderBy('score', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((s) => {
      const d = s.data();
      return {
        id: s.id,
        ownerId: String(d.ownerId ?? ''),
        playerName: String(d.playerName ?? 'Player'),
        teamCode: String(d.teamCode ?? 'IND'),
        format: (d.format as MatchFormat | 'CAREER' | 'MINIGAME') ?? 'T20',
        score: Number(d.score ?? 0),
        wickets: Number(d.wickets ?? 0),
        strikeRate: Number(d.strikeRate ?? 0),
        label: String(d.label ?? ''),
        createdAt: d.createdAt?.toMillis?.() ?? Date.now(),
        source: 'cloud',
      };
    });
  } catch (error) {
    console.warn('Could not fetch cloud leaderboard (using local cache):', error);
    return [];
  }
}

export async function submitLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'createdAt' | 'source'>
): Promise<LeaderboardEntry> {
  const local = saveLocalLeaderboardEntry(entry);
  const user = auth.currentUser;
  if (!user) return local;

  const entryId = `lb_${Date.now()}_${Math.floor(Math.random() * 99999)}`;
  const path = `leaderboard/${entryId}`;
  try {
    const teamCode = entry.teamCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'XI';
    await setDoc(doc(db, 'leaderboard', entryId), {
      ownerId: user.uid,
      visibility: 'public',
      playerName: entry.playerName.trim().slice(0, 40) || 'Player',
      teamCode: teamCode.length < 2 ? `${teamCode}X` : teamCode,
      format: entry.format,
      score: Math.max(0, Math.min(5000, Math.round(entry.score))),
      wickets: Math.max(0, Math.min(20, Math.round(entry.wickets))),
      strikeRate: Math.max(0, Math.min(600, Math.round(entry.strikeRate))),
      label: entry.label.trim().slice(0, 60) || entry.format,
      createdAt: serverTimestamp(),
    });
    return { ...local, id: entryId, source: 'cloud', ownerId: user.uid };
  } catch (error) {
    console.warn('Cloud leaderboard post failed, kept locally:', error);
    return local;
  }
}

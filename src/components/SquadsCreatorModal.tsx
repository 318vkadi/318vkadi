import React, { useRef, useState } from 'react';
import { X, Plus, Trash2, Check, Upload, Download } from 'lucide-react';
import { STADIUMS } from '../game/squads';
import type {
  BattingHand,
  BeardStyle,
  BowlingStyle,
  HairStyle,
  LeagueGroup,
  Player,
  PlayerRole,
  Team,
} from '../game/types';
import { PlayerPortrait } from './PlayerPortrait';

interface SquadsCreatorModalProps {
  teams: Team[];
  onSaveCustomTeam: (team: Team) => void;
  onImportTeams: (teams: Team[]) => void;
  onDeleteCustomTeam: (teamId: string) => void;
  onClose: () => void;
}

const SKIN_TONES = ['#f2ccb0', '#e8bc96', '#d1a27c', '#c58f65', '#a6704b', '#7d5438', '#543523'];
const HAIR_COLORS = ['#181412', '#3d2a1e', '#6d4e34', '#9c6f3e', '#b35c2a'];
const HAIR_STYLES: HairStyle[] = ['short', 'fade', 'curly', 'spiky', 'long', 'bun', 'bald'];
const BEARD_STYLES: BeardStyle[] = ['none', 'stubble', 'full', 'mustache', 'goatee'];

export const SquadsCreatorModal: React.FC<SquadsCreatorModalProps> = ({
  teams,
  onSaveCustomTeam,
  onImportTeams,
  onDeleteCustomTeam,
  onClose,
}) => {
  const [tab, setTab] = useState<'BROWSE' | 'CREATE' | 'IMPORT'>('BROWSE');
  const [group, setGroup] = useState<LeagueGroup>('IPL');
  const [selectedTeamId, setSelectedTeamId] = useState(
    teams.find((t) => t.group === 'IPL')?.id ?? teams[0]?.id ?? 'ind'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Custom team creator state
  const [teamName, setTeamName] = useState('Mumbai Strikers XI');
  const [shortCode, setShortCode] = useState('MSX');
  const [primaryColor, setPrimaryColor] = useState('#1d4ed8');
  const [accentColor, setAccentColor] = useState('#eab826');
  const [stadiumId, setStadiumId] = useState('wankhede');
  const [pName, setPName] = useState('Rohan Verma');
  const [pRole, setPRole] = useState<PlayerRole>('ALL');
  const [pHand, setPHand] = useState<BattingHand>('RHB');
  const [pBowl, setPBowl] = useState<BowlingStyle>('FAST');
  const [pBat, setPBat] = useState(88);
  const [pBowlR, setPBowlR] = useState(82);
  const [skinTone, setSkinTone] = useState(SKIN_TONES[3]);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [hairStyle, setHairStyle] = useState<HairStyle>('fade');
  const [beardStyle, setBeardStyle] = useState<BeardStyle>('full');
  const [draftPlayers, setDraftPlayers] = useState<Player[]>([]);
  const [savedMsg, setSavedMsg] = useState('');

  const filtered = teams.filter((t) => t.group === group);
  const activeTeam =
    filtered.find((t) => t.id === selectedTeamId) ?? filtered[0] ?? teams[0];

  const previewFace = { skinTone, hairColor, hairStyle, beardStyle };

  const addDraftPlayer = () => {
    const clean = pName.trim();
    if (!clean) return;
    const parts = clean.split(/\s+/);
    const shortName = parts.length > 1 ? `${parts[0][0]}. ${parts[parts.length - 1]}` : clean;
    const newP: Player = {
      id: `cp_${Date.now()}_${draftPlayers.length}`,
      name: clean,
      shortName,
      jerseyNumber: (draftPlayers.length * 7 + 7) % 99 || 10,
      role: pRole,
      batHand: pHand,
      bowlStyle: pBowl,
      ratings: {
        t20: { bat: pBat, bowl: pBowlR, field: 82 },
        odi: { bat: pBat, bowl: pBowlR, field: 82 },
        test: { bat: Math.max(40, pBat - 2), bowl: Math.min(99, pBowlR + 2), field: 82 },
      },
      face: previewFace,
    };
    setDraftPlayers((prev) => [...prev, newP]);
    setPName('');
  };

  const handleSaveTeam = () => {
    const name = teamName.trim();
    const code = shortCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (name.length < 2 || code.length < 2) {
      setSavedMsg('Enter a team name and 2–4 letter code.');
      return;
    }
    const roster = [...draftPlayers];
    // Auto-fill remaining XI slots with crisp generated players so team is immediately match-ready
    while (roster.length < 11) {
      const idx = roster.length + 1;
      roster.push({
        id: `auto_${Date.now()}_${idx}`,
        name: `${code} Player ${idx}`,
        shortName: `${code} #${idx}`,
        jerseyNumber: idx,
        role: idx <= 5 ? 'BAT' : idx <= 7 ? 'ALL' : 'BOWL',
        batHand: idx % 3 === 0 ? 'LHB' : 'RHB',
        bowlStyle: idx > 7 ? (idx % 2 === 0 ? 'FAST' : 'LEG_SPIN') : 'MEDIUM',
        ratings: {
          t20: { bat: 78 + (idx % 12), bowl: 72 + (idx % 14), field: 80 },
          odi: { bat: 78 + (idx % 12), bowl: 72 + (idx % 14), field: 80 },
          test: { bat: 76 + (idx % 12), bowl: 74 + (idx % 14), field: 80 },
        },
        face: {
          skinTone: SKIN_TONES[idx % SKIN_TONES.length],
          hairColor: HAIR_COLORS[idx % HAIR_COLORS.length],
          hairStyle: HAIR_STYLES[idx % HAIR_STYLES.length],
          beardStyle: BEARD_STYLES[idx % BEARD_STYLES.length],
        },
      });
    }

    const team: Team = {
      id: `custom_${Date.now()}`,
      name,
      shortCode: code,
      group: 'CUSTOM',
      primaryColor,
      accentColor,
      homeStadiumId: stadiumId,
      isCustom: true,
      players: roster,
    };
    onSaveCustomTeam(team);
    setSavedMsg(`Saved ${team.name}! Available in all matches.`);
    setDraftPlayers([]);
  };

  const parseAndImportJson = (raw: string) => {
    if (raw.length > 262_144) {
      setImportStatus({ ok: false, text: 'JSON file is too large (max 256 KB).' });
      return;
    }
    const isHex = (v: unknown, fallback: string) =>
      typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : fallback;
    const clampRating = (v: unknown, fallback: number) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(1, Math.min(99, Math.round(n))) : fallback;
    };
    const allowedBowls: BowlingStyle[] = ['FAST', 'MEDIUM', 'SWING', 'OFF_SPIN', 'LEG_SPIN', 'LA_SPIN', 'NONE'];
    const validStadiumIds = new Set(STADIUMS.map((s) => s.id));

    try {
      const parsed = JSON.parse(raw);
      const list = (Array.isArray(parsed) ? parsed : [parsed]).slice(0, 20);
      const valid: Team[] = [];
      for (const item of list) {
        if (!item || typeof item !== 'object' || typeof item.name !== 'string' || typeof item.shortCode !== 'string' || !Array.isArray(item.players)) {
          continue;
        }
        const safeCode = String(item.shortCode).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'XI';
        const normalizedCode = safeCode.length < 2 ? `${safeCode}X` : safeCode;
        const safePlayers: Player[] = item.players
          .slice(0, 16)
          .filter((pl: unknown): pl is Partial<Player> => Boolean(pl && typeof pl === 'object' && typeof (pl as Partial<Player>).name === 'string'))
          .map((pl: Partial<Player>, idx: number) => {
            const rawName = String(pl.name).trim().slice(0, 40) || `Player ${idx + 1}`;
            const rawBowl = String(pl.bowlStyle ?? 'MEDIUM') as BowlingStyle;
            const rawFace = pl.face && typeof pl.face === 'object' ? pl.face : null;
            const rawHair = rawFace?.hairStyle as HairStyle;
            const rawBeard = rawFace?.beardStyle as BeardStyle;
            const r = pl.ratings && typeof pl.ratings === 'object' ? pl.ratings : null;
            return {
              id: `imp_${Date.now()}_${valid.length}_${idx}`,
              name: rawName,
              shortName: String(pl.shortName || rawName).trim().slice(0, 14) || rawName.slice(0, 14),
              jerseyNumber: Math.max(0, Math.min(99, Math.round(Number(pl.jerseyNumber) || idx + 1))),
              role: (['BAT', 'BOWL', 'ALL', 'WK'].includes(String(pl.role)) ? pl.role : 'BAT') as PlayerRole,
              batHand: (pl.batHand === 'LHB' ? 'LHB' : 'RHB') as BattingHand,
              bowlStyle: allowedBowls.includes(rawBowl) ? rawBowl : 'MEDIUM',
              ratings: {
                t20: {
                  bat: clampRating(r?.t20?.bat, 80),
                  bowl: clampRating(r?.t20?.bowl, 72),
                  field: clampRating(r?.t20?.field, 80),
                },
                odi: {
                  bat: clampRating(r?.odi?.bat, 80),
                  bowl: clampRating(r?.odi?.bowl, 72),
                  field: clampRating(r?.odi?.field, 80),
                },
                test: {
                  bat: clampRating(r?.test?.bat, 78),
                  bowl: clampRating(r?.test?.bowl, 74),
                  field: clampRating(r?.test?.field, 80),
                },
              },
              face: {
                skinTone: isHex(rawFace?.skinTone, SKIN_TONES[idx % SKIN_TONES.length]),
                hairColor: isHex(rawFace?.hairColor, HAIR_COLORS[idx % HAIR_COLORS.length]),
                hairStyle: HAIR_STYLES.includes(rawHair) ? rawHair : HAIR_STYLES[idx % HAIR_STYLES.length],
                beardStyle: BEARD_STYLES.includes(rawBeard) ? rawBeard : BEARD_STYLES[idx % BEARD_STYLES.length],
              },
            };
          });
        while (safePlayers.length < 11) {
          const idx = safePlayers.length + 1;
          safePlayers.push({
            id: `imp_fill_${Date.now()}_${valid.length}_${idx}`,
            name: `${normalizedCode} Player ${idx}`,
            shortName: `${normalizedCode} #${idx}`,
            jerseyNumber: idx,
            role: idx <= 5 ? 'BAT' : idx <= 7 ? 'ALL' : 'BOWL',
            batHand: idx % 3 === 0 ? 'LHB' : 'RHB',
            bowlStyle: idx > 7 ? 'FAST' : 'MEDIUM',
            ratings: {
              t20: { bat: 78, bowl: 74, field: 80 },
              odi: { bat: 78, bowl: 74, field: 80 },
              test: { bat: 76, bowl: 74, field: 80 },
            },
            face: {
              skinTone: SKIN_TONES[idx % SKIN_TONES.length],
              hairColor: HAIR_COLORS[idx % HAIR_COLORS.length],
              hairStyle: HAIR_STYLES[idx % HAIR_STYLES.length],
              beardStyle: BEARD_STYLES[idx % BEARD_STYLES.length],
            },
          });
        }
        const rawName = String(item.name).trim().slice(0, 40);
        if (rawName.length < 2) continue;
        valid.push({
          id: `custom_imp_${Date.now()}_${valid.length}`,
          name: rawName,
          shortCode: normalizedCode,
          group: 'CUSTOM',
          primaryColor: isHex(item.primaryColor, '#1d4ed8'),
          accentColor: isHex(item.accentColor, '#eab826'),
          homeStadiumId:
            typeof item.homeStadiumId === 'string' && validStadiumIds.has(item.homeStadiumId)
              ? item.homeStadiumId
              : 'wankhede',
          isCustom: true,
          players: safePlayers,
        });
      }
      if (valid.length === 0) {
        setImportStatus({ ok: false, text: 'No valid team found. Each team needs name, shortCode, and players[].' });
        return;
      }
      onImportTeams(valid);
      setImportStatus({ ok: true, text: `Imported ${valid.length} team${valid.length === 1 ? '' : 's'} into Custom Teams!` });
      setImportText('');
      setGroup('CUSTOM');
      setSelectedTeamId(valid[0].id);
    } catch {
      setImportStatus({ ok: false, text: 'Invalid JSON format. Export a team first to copy the exact structure.' });
    }
  };

  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(teams, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '318-all-teams.json';
    a.click();
    URL.revokeObjectURL(url);
    setImportStatus({ ok: true, text: `Exported all ${teams.length} teams as JSON.` });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 262_144) {
      setImportStatus({ ok: false, text: 'JSON file is too large (max 256 KB).' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => parseAndImportJson(String(reader.result ?? ''));
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/78 p-0 sm:p-6">
      <div className="w-full max-w-4xl max-h-[94dvh] sm:max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#101c15] border-t sm:border border-white/15 shadow-2xl pb-safe">
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-[#101c15] border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f6f3ea]">
              Squads &amp; Import
            </h2>
            <div className="flex gap-1 bg-black/30 p-1 rounded-lg">
              {(['BROWSE', 'CREATE', 'IMPORT'] as const).map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setTab(tk)}
                  className={`px-2.5 sm:px-3 py-1 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
                    tab === tk ? 'bg-[#eab826] text-[#111a14]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {tk === 'BROWSE' ? '2026 Squads' : tk === 'CREATE' ? 'Create' : 'Import'}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close squads and creator"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {tab === 'BROWSE' ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(['INTL', 'IPL', 'BBL', 'CUSTOM'] as LeagueGroup[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGroup(g);
                        setSearchQuery('');
                        const first = teams.find((t) => t.group === g);
                        if (first) setSelectedTeamId(first.id);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        group === g && !searchQuery.trim() ? 'bg-[#34d399] text-[#0c1812]' : 'bg-white/8 text-white/80 hover:bg-white/15'
                      }`}
                    >
                      {g === 'INTL' ? 'International' : g === 'CUSTOM' ? 'Custom Teams' : g}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Virat, Rohit, Gill, Dhoni..."
                  aria-label="Search players"
                  className="w-full sm:w-64 rounded-lg bg-[#0b1510] border border-white/20 px-3 py-1.5 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#eab826]"
                />
              </div>

              {searchQuery.trim() ? (() => {
                const q = searchQuery.trim().toLowerCase();
                const matches: { team: Team; player: Player }[] = [];
                const seen = new Set<string>();
                teams.forEach((t) => {
                  t.players.forEach((pl) => {
                    const key = `${t.id}:${pl.id}`;
                    if (!seen.has(key) && (pl.name.toLowerCase().includes(q) || t.name.toLowerCase().includes(q) || t.shortCode.toLowerCase().includes(q))) {
                      seen.add(key);
                      matches.push({ team: t, player: pl });
                    }
                  });
                });
                return (
                  <div className="rounded-xl bg-[#0b1510] border border-white/10 p-4">
                    <p className="text-xs text-white/65 mb-3">
                      {matches.length} player{matches.length === 1 ? '' : 's'} matching &ldquo;{searchQuery.trim()}&rdquo;
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {matches.map(({ team, player: pl }) => (
                        <div key={`${team.id}_${pl.id}`} className="flex items-center gap-2.5 rounded-lg bg-white/5 p-2">
                          <PlayerPortrait
                            face={pl.face}
                            primaryColor={team.primaryColor}
                            accentColor={team.accentColor}
                            headgear={pl.role === 'BOWL' ? 'cap' : 'none'}
                            size={44}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              #{pl.jerseyNumber} {pl.name}
                            </div>
                            <div className="text-[10px] text-white/65">
                              {team.shortCode} · {pl.role} · {pl.batHand}
                            </div>
                            <div className="text-[10px] font-mono-num text-[#eab826] mt-0.5">
                              T20 {pl.ratings.t20.bat}/{pl.ratings.t20.bowl} · ODI {pl.ratings.odi.bat}/{pl.ratings.odi.bowl} · Test {pl.ratings.test.bat}/{pl.ratings.test.bowl}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })() : null}

              {searchQuery.trim() ? null : filtered.length === 0 ? (
                <p className="text-xs text-white/60 py-8 text-center">
                  No custom teams yet. Switch to Create Team to build your squad.
                </p>
              ) : (
                <>
                  <div className="flex overflow-x-auto flex-nowrap gap-2 pb-1 -mx-1 px-1">
                    {filtered.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTeamId(t.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap shrink-0 ${
                          activeTeam.id === t.id
                            ? 'border-[#eab826] bg-white/12 text-white'
                            : 'border-white/10 bg-[#0b1510] text-white/75'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: t.primaryColor }}
                        />
                        {t.shortCode} <span className="hidden sm:inline opacity-75 font-medium">· {t.name}</span>
                      </button>
                    ))}
                  </div>

                  {activeTeam && (
                    <div className="rounded-xl bg-[#0b1510] border border-white/10 p-4">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
                        <div>
                          <h3 className="font-display text-2xl font-bold text-white leading-none">
                            {activeTeam.name} ({activeTeam.shortCode})
                          </h3>
                          <p className="text-xs text-white/60 mt-0.5">
                            {activeTeam.players.length} players · Test / ODI / T20 ratings
                          </p>
                        </div>
                        {activeTeam.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomTeam(activeTeam.id)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {activeTeam.players.map((pl) => (
                          <div
                            key={pl.id}
                            className="flex items-center gap-2.5 rounded-lg bg-white/5 p-2"
                          >
                            <PlayerPortrait
                              face={pl.face}
                              primaryColor={activeTeam.primaryColor}
                              accentColor={activeTeam.accentColor}
                              headgear={pl.role === 'BOWL' ? 'cap' : 'none'}
                              size={44}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate">
                                #{pl.jerseyNumber} {pl.name}
                              </div>
                              <div className="text-[10px] text-white/65">
                                {pl.role} · {pl.batHand} · {pl.bowlStyle.replace('_', ' ')}
                              </div>
                              <div className="text-[10px] font-mono-num text-[#eab826] mt-0.5">
                                T20 {pl.ratings.t20.bat}/{pl.ratings.t20.bowl} · ODI {pl.ratings.odi.bat}/{pl.ratings.odi.bowl} · Test {pl.ratings.test.bat}/{pl.ratings.test.bowl}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : tab === 'IMPORT' ? (
            <div className="flex flex-col gap-4">
              <div className="rounded-xl bg-[#0b1510] border border-white/12 p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">Import / Export Teams JSON</h3>
                    <p className="text-xs text-white/65 mt-0.5">
                      All {teams.filter((t) => t.group === 'IPL').length} IPL 2026 teams, {teams.filter((t) => t.group === 'INTL').length} International teams &amp; {teams.filter((t) => t.group === 'BBL').length} BBL clubs are already built in. Import any extra team pack below!
                    </p>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleExportAll}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#34d399]" />
                      Export All ({teams.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload JSON
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                </div>

                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={7}
                  placeholder={'[\n  {\n    "name": "Legends XI",\n    "shortCode": "LEG",\n    "primaryColor": "#1d4ed8",\n    "accentColor": "#eab826",\n    "players": [{ "name": "Sachin Tendulkar", "role": "BAT", "batHand": "RHB" }]\n  }\n]'}
                  className="w-full rounded-lg bg-[#101c15] border border-white/20 p-3 text-xs font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-[#eab826]"
                />

                {importStatus && (
                  <p className={`text-xs font-semibold ${importStatus.ok ? 'text-[#34d399]' : 'text-rose-400'}`}>
                    {importStatus.text}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => parseAndImportJson(importText)}
                  disabled={!importText.trim()}
                  className="w-full py-3 rounded-xl bg-[#34d399] disabled:opacity-45 hover:bg-[#4ae0a8] text-[#0c1812] font-display text-2xl font-extrabold cursor-pointer"
                >
                  Import Pasted Team(s)
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Team Identity */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-white">Team Identity</h3>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Team Name"
                    maxLength={40}
                    className="col-span-2 rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={shortCode}
                    onChange={(e) => setShortCode(e.target.value.toUpperCase())}
                    placeholder="CODE"
                    maxLength={4}
                    className="rounded-lg bg-[#0b1510] border border-white/20 px-3 py-2 text-xs text-white uppercase font-mono-num"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <label className="flex items-center gap-2 bg-[#0b1510] rounded-lg p-2 border border-white/15">
                    <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-6 h-6 cursor-pointer" />
                    <span className="text-white/80">Jersey</span>
                  </label>
                  <label className="flex items-center gap-2 bg-[#0b1510] rounded-lg p-2 border border-white/15">
                    <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-6 h-6 cursor-pointer" />
                    <span className="text-white/80">Trim</span>
                  </label>
                  <select
                    value={stadiumId}
                    onChange={(e) => setStadiumId(e.target.value)}
                    className="rounded-lg bg-[#0b1510] border border-white/15 px-2 text-white"
                  >
                    {STADIUMS.slice(0, 6).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.city}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Custom Player Face Builder */}
                <h3 className="text-sm font-bold text-white mt-2">Add Custom Player</h3>
                <div className="rounded-xl bg-[#0b1510] border border-white/12 p-3 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <PlayerPortrait
                      face={previewFace}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      size={66}
                    />
                    <div className="flex-1 flex flex-col gap-2">
                      <input
                        type="text"
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        placeholder="Player full name"
                        className="rounded-lg bg-[#101c15] border border-white/20 px-2.5 py-1.5 text-xs text-white"
                      />
                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        <select value={pRole} onChange={(e) => setPRole(e.target.value as PlayerRole)} className="rounded bg-[#101c15] border border-white/20 px-1.5 py-1 text-white">
                          <option value="BAT">BAT</option>
                          <option value="WK">WK</option>
                          <option value="ALL">ALL</option>
                          <option value="BOWL">BOWL</option>
                        </select>
                        <select value={pHand} onChange={(e) => setPHand(e.target.value as BattingHand)} className="rounded bg-[#101c15] border border-white/20 px-1.5 py-1 text-white">
                          <option value="RHB">RHB</option>
                          <option value="LHB">LHB</option>
                        </select>
                        <select value={pBowl} onChange={(e) => setPBowl(e.target.value as BowlingStyle)} className="rounded bg-[#101c15] border border-white/20 px-1.5 py-1 text-white">
                          <option value="FAST">Fast</option>
                          <option value="SWING">Swing</option>
                          <option value="LEG_SPIN">Leg Spin</option>
                          <option value="OFF_SPIN">Off Spin</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-white/60 w-10">Skin</span>
                    {SKIN_TONES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSkinTone(st)}
                        className={`w-6 h-6 rounded-full cursor-pointer ${skinTone === st ? 'ring-2 ring-[#eab826]' : ''}`}
                        style={{ backgroundColor: st }}
                        aria-label="Pick skin tone"
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <select value={hairStyle} onChange={(e) => setHairStyle(e.target.value as HairStyle)} className="rounded bg-[#101c15] border border-white/20 px-2 py-1.5 text-white">
                      {HAIR_STYLES.map((hs) => <option key={hs} value={hs}>Hair: {hs}</option>)}
                    </select>
                    <select value={beardStyle} onChange={(e) => setBeardStyle(e.target.value as BeardStyle)} className="rounded bg-[#101c15] border border-white/20 px-2 py-1.5 text-white">
                      {BEARD_STYLES.map((bs) => <option key={bs} value={bs}>Beard: {bs}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-white/60 w-10">Hair</span>
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        onClick={() => setHairColor(hc)}
                        className={`w-5 h-5 rounded-full cursor-pointer ${hairColor === hc ? 'ring-2 ring-[#eab826]' : ''}`}
                        style={{ backgroundColor: hc }}
                        aria-label="Pick hair color"
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-white/80">
                    <label>
                      Bat ({pBat})
                      <input type="range" min={40} max={99} value={pBat} onChange={(e) => setPBat(Number(e.target.value))} className="w-full accent-[#eab826]" />
                    </label>
                    <label>
                      Bowl ({pBowlR})
                      <input type="range" min={40} max={99} value={pBowlR} onChange={(e) => setPBowlR(Number(e.target.value))} className="w-full accent-[#34d399]" />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={addDraftPlayer}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Player to Squad
                  </button>
                </div>
              </div>

              {/* Draft Roster & Save */}
              <div className="flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white mb-2">
                    Draft Players ({draftPlayers.length} / 11 custom)
                  </h3>
                  <p className="text-[11px] text-white/60 mb-3">
                    Any remaining squad slots auto-fill with balanced players when you save.
                  </p>
                  <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                    {draftPlayers.map((pl) => (
                      <div key={pl.id} className="flex items-center gap-2 rounded-lg bg-[#0b1510] p-2">
                        <PlayerPortrait face={pl.face} primaryColor={primaryColor} accentColor={accentColor} size={36} />
                        <div className="flex-1 text-xs">
                          <div className="font-bold text-white">{pl.name}</div>
                          <div className="text-[10px] text-white/65">
                            {pl.role} · BAT {pl.ratings.t20.bat} · BOWL {pl.ratings.t20.bowl}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDraftPlayers((prev) => prev.filter((x) => x.id !== pl.id))}
                          className="text-rose-400 p-1 cursor-pointer"
                          aria-label={`Remove ${pl.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  {savedMsg && (
                    <div className="flex items-center gap-1.5 text-xs text-[#34d399] mb-2">
                      <Check className="w-4 h-4" />
                      {savedMsg}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveTeam}
                    className="w-full py-3 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-2xl font-extrabold cursor-pointer"
                  >
                    Save Custom Team
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

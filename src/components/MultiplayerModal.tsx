import React, { useState } from 'react';
import { X, Wifi, Users, Copy, Check } from 'lucide-react';
import type { MatchConfig, Team } from '../game/types';

interface MultiplayerModalProps {
  teams: Team[];
  playerName: string;
  onStartLocal2P: (config: MatchConfig) => void;
  onlineRoomCode: string | null;
  onlineRole: 'host' | 'guest' | null;
  onlineStatus: string;
  onlineError: string | null;
  onCreateOnlineRoom: (teamId: string, overs: number, name: string) => void;
  onJoinOnlineRoom: (code: string, teamId: string, name: string) => void;
  onLeaveOnlineRoom: () => void;
  onClose: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  teams,
  playerName,
  onStartLocal2P,
  onlineRoomCode,
  onlineStatus,
  onlineError,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onLeaveOnlineRoom,
  onClose,
}) => {
  const [name, setName] = useState(playerName);
  const [teamA, setTeamA] = useState('ind');
  const [teamB, setTeamB] = useState('aus');
  const [overs, setOvers] = useState(2);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    if (!onlineRoomCode) return;
    navigator.clipboard?.writeText(onlineRoomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#101c15] border border-white/15 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display text-3xl font-extrabold text-[#f6f3ea]">Multiplayer</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close multiplayer lobby"
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Online WebSocket Multiplayer */}
          <div className="rounded-xl bg-[#0b1510] border border-[#60a5fa]/35 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Wifi className="w-4 h-4 text-[#60a5fa]" />
                Online Live Room (WebSocket)
              </div>
              <span className="text-[11px] text-white/60">{onlineStatus}</span>
            </div>

            {!onlineRoomCode ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-white"
                  />
                  <select
                    value={teamA}
                    onChange={(e) => setTeamA(e.target.value)}
                    className="rounded-lg bg-[#101c15] border border-white/20 px-2.5 py-2 text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={overs}
                    onChange={(e) => setOvers(Number(e.target.value))}
                    className="rounded-lg bg-[#101c15] border border-white/20 px-2.5 py-2 text-white"
                  >
                    <option value={1}>1 Over Super Duel</option>
                    <option value={2}>2 Overs</option>
                    <option value={5}>5 Overs</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onCreateOnlineRoom(teamA, overs, name.trim() || 'Player')}
                    className="px-5 py-2 rounded-lg bg-[#60a5fa] hover:bg-[#7bb6fc] text-[#0b1510] text-xs font-extrabold cursor-pointer"
                  >
                    Create Room
                  </button>
                  <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="6-char room code"
                      maxLength={6}
                      className="flex-1 rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-xs font-mono-num text-white uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => onJoinOnlineRoom(joinCode, teamA, name.trim() || 'Challenger')}
                      disabled={joinCode.trim().length < 4}
                      className="px-4 py-2 rounded-lg bg-white/15 disabled:opacity-40 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
                {onlineError && <p className="text-xs text-rose-400">{onlineError}</p>}
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div>
                  <span className="text-xs text-white/60 block">Share Room Code with Opponent</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono-num text-3xl font-extrabold text-[#eab826] tracking-widest">
                      {onlineRoomCode}
                    </span>
                    <button
                      type="button"
                      onClick={copyCode}
                      className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      aria-label="Copy room code"
                    >
                      {copied ? <Check className="w-4 h-4 text-[#34d399]" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLeaveOnlineRoom}
                  className="px-4 py-2 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 text-rose-200 text-xs font-bold cursor-pointer"
                >
                  Leave Room
                </button>
              </div>
            )}
          </div>

          {/* Local Pass & Play 2-Player Mode */}
          <div className="rounded-xl bg-[#0b1510] border border-white/12 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Users className="w-4 h-4 text-[#34d399]" />
              Local Pass &amp; Play (2 Players · Same Device)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <select
                value={teamA}
                onChange={(e) => setTeamA(e.target.value)}
                className="rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-white"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    P1: {t.name}
                  </option>
                ))}
              </select>
              <select
                value={teamB}
                onChange={(e) => setTeamB(e.target.value)}
                className="rounded-lg bg-[#101c15] border border-white/20 px-3 py-2 text-white"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    P2: {t.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                onStartLocal2P({
                  mode: 'LOCAL_2P',
                  format: 'T20',
                  overs,
                  wicketsLimit: 10,
                  userTeamId: teamA,
                  oppTeamId: teamB === teamA ? 'aus' : teamB,
                  stadiumId: 'wankhede',
                  weather: 'DUSK_DEW',
                  pitch: 'BALANCED',
                  difficulty: 'MEDIUM',
                  userBatsFirst: true,
                  playerName: name || 'Player 1',
                  player2Name: 'Player 2',
                })
              }
              className="self-start px-5 py-2.5 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-xl font-extrabold cursor-pointer"
            >
              Start Local 2P Match
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { generateDelivery, resolveBallOutcome } from './src/game/physics.ts';
import { applyBallOutcome, createInnings, getPowerplayInfo } from './src/game/matchState.ts';
import { getStadiumById, getTeamById } from './src/game/squads.ts';
import type {
  BallOutcome,
  DeliverySpec,
  DeliveryType,
  InningsState,
  MatchFormat,
  PitchType,
  ShotType,
  WeatherType,
} from './src/game/types.ts';

const PORT = Number(process.env.PORT ?? 3000);

interface RoomPlayer {
  id: string;
  name: string;
  teamId: string;
  ws: WebSocket;
  connected: boolean;
}

interface OnlineRoom {
  code: string;
  format: MatchFormat;
  overs: number;
  stadiumId: string;
  weather: WeatherType;
  pitch: PitchType;
  players: [RoomPlayer, RoomPlayer | null];
  phase: 'WAITING' | 'BOWL_SELECT' | 'DELIVERED' | 'INNINGS_BREAK' | 'FINISHED';
  inningsNum: 1 | 2;
  innings: InningsState | null;
  firstInnings: InningsState | null;
  activeDelivery: DeliverySpec | null;
  batterIsHost: boolean;
  lastOutcome: BallOutcome | null;
  updatedAt: number;
}

const rooms = new Map<string, OnlineRoom>();

const MAX_ROOMS = 200;
const ALLOWED_FORMATS = new Set<MatchFormat>(['T20', 'ODI', 'TEST', 'IPL', 'BBL']);
const ALLOWED_WEATHERS = new Set<WeatherType>(['SUNNY', 'OVERCAST', 'DUSK_DEW', 'DRIZZLE', 'WINDY']);
const ALLOWED_PITCHES = new Set<PitchType>(['BALANCED', 'GREEN', 'DUSTY', 'HARD', 'CRACKED']);
const ALLOWED_DELIVERIES = new Set<DeliveryType>([
  'STOCK',
  'YORKER',
  'BOUNCER',
  'INSWINGER',
  'OUTSWINGER',
  'OFF_CUTTER',
  'LEG_SPIN',
  'OFF_SPIN',
  'GOOGLY',
  'SLOWER',
]);
const ALLOWED_SHOTS = new Set<ShotType>(['LEFT', 'STRAIGHT', 'RIGHT', 'LOFT', 'DEFEND']);

function clampFinite(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeId(value: unknown, fallback: string): string {
  const clean = String(value ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  return clean || fallback;
}

function makeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? makeCode() : code;
}

function sendJson(ws: WebSocket | undefined | null, payload: unknown): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: OnlineRoom) {
  return {
    code: room.code,
    format: room.format,
    overs: room.overs,
    stadiumId: room.stadiumId,
    weather: room.weather,
    pitch: room.pitch,
    phase: room.phase,
    inningsNum: room.inningsNum,
    batterIsHost: room.batterIsHost,
    host: {
      name: room.players[0].name,
      teamId: room.players[0].teamId,
      connected: room.players[0].connected,
    },
    guest: room.players[1]
      ? {
          name: room.players[1].name,
          teamId: room.players[1].teamId,
          connected: room.players[1].connected,
        }
      : null,
    innings: room.innings,
    firstInnings: room.firstInnings,
    activeDelivery: room.activeDelivery,
    lastOutcome: room.lastOutcome,
  };
}

function broadcastRoom(room: OnlineRoom, extraEvent?: Record<string, unknown>): void {
  const snapshot = serializeRoom(room);
  const msg = { type: 'room:state', room: snapshot, ...extraEvent };
  sendJson(room.players[0].ws, msg);
  if (room.players[1]) sendJson(room.players[1].ws, msg);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const open = Array.from(rooms.values())
      .filter((r) => r.phase === 'WAITING')
      .slice(0, 12)
      .map((r) => ({
        code: r.code,
        hostName: r.players[0].name,
        teamId: r.players[0].teamId,
        format: r.format,
        overs: r.overs,
        stadiumId: r.stadiumId,
      }));
    res.json({ rooms: open });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });

  wss.on('connection', (ws) => {
    let currentRoomCode: string | null = null;
    let playerRole: 'host' | 'guest' | null = null;

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        data = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(data.type ?? '');

      if (type === 'room:create') {
        if (currentRoomCode) {
          const prev = rooms.get(currentRoomCode);
          if (prev && playerRole === 'host' && (!prev.players[1] || !prev.players[1].connected)) {
            rooms.delete(currentRoomCode);
          }
        }
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: 'room:error', message: 'Server rooms are full. Try again shortly.' });
          return;
        }
        const code = makeCode();
        const hostName = String(data.name ?? 'Host').trim().slice(0, 30) || 'Host';
        const teamId = sanitizeId(data.teamId, 'ind');
        const rawFormat = String(data.format ?? 'T20') as MatchFormat;
        const format: MatchFormat = ALLOWED_FORMATS.has(rawFormat) ? rawFormat : 'T20';
        const overs = Math.round(clampFinite(data.overs, 2, 1, 20));
        const stadiumId = sanitizeId(data.stadiumId, 'wankhede');
        const rawWeather = String(data.weather ?? 'SUNNY') as WeatherType;
        const weather: WeatherType = ALLOWED_WEATHERS.has(rawWeather) ? rawWeather : 'SUNNY';
        const rawPitch = String(data.pitch ?? 'BALANCED') as PitchType;
        const pitch: PitchType = ALLOWED_PITCHES.has(rawPitch) ? rawPitch : 'BALANCED';

        const room: OnlineRoom = {
          code,
          format,
          overs,
          stadiumId,
          weather,
          pitch,
          players: [{ id: `p_${Date.now()}_h`, name: hostName, teamId, ws, connected: true }, null],
          phase: 'WAITING',
          inningsNum: 1,
          innings: null,
          firstInnings: null,
          activeDelivery: null,
          batterIsHost: true,
          lastOutcome: null,
          updatedAt: Date.now(),
        };
        rooms.set(code, room);
        currentRoomCode = code;
        playerRole = 'host';
        sendJson(ws, { type: 'room:joined', role: 'host', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:join') {
        const code = String(data.code ?? '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Room ${code} not found.` });
          return;
        }
        if (room.players[1] && room.players[1].connected) {
          sendJson(ws, { type: 'room:error', message: `Room ${code} is already full.` });
          return;
        }
        const guestName = String(data.name ?? 'Challenger').trim().slice(0, 30) || 'Challenger';
        const teamId = sanitizeId(data.teamId, 'aus');
        room.players[1] = {
          id: `p_${Date.now()}_g`,
          name: guestName,
          teamId,
          ws,
          connected: true,
        };
        room.phase = 'BOWL_SELECT';
        room.inningsNum = 1;
        room.batterIsHost = true;
        const hostTeam = getTeamById(room.players[0].teamId);
        const guestTeam = getTeamById(room.players[1].teamId);
        room.innings = createInnings(hostTeam, guestTeam, room.overs * 6, null, room.format);
        room.activeDelivery = null;
        room.lastOutcome = null;
        room.updatedAt = Date.now();
        currentRoomCode = code;
        playerRole = 'guest';
        sendJson(ws, { type: 'room:joined', role: 'guest', room: serializeRoom(room) });
        broadcastRoom(room);
        return;
      }

      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room || !room.players[1] || !room.innings) return;

      if (type === 'match:bowl' && room.phase === 'BOWL_SELECT') {
        const isBowlerTurn =
          (playerRole === 'host' && !room.batterIsHost) ||
          (playerRole === 'guest' && room.batterIsHost);
        if (!isBowlerTurn) return;

        const bowlTeam = getTeamById(room.batterIsHost ? room.players[1].teamId : room.players[0].teamId);
        const bowler = bowlTeam.players[room.innings.currentBowlerIndex];
        const rawDelivery = String(data.deliveryType ?? 'STOCK') as DeliveryType;
        const forced = {
          type: ALLOWED_DELIVERIES.has(rawDelivery) ? rawDelivery : 'STOCK',
          line: clampFinite(data.line, 0, -0.9, 0.9),
          length: clampFinite(data.length, 0.35, 0.05, 0.92),
        };
        room.activeDelivery = generateDelivery(
          bowler,
          room.weather,
          room.pitch,
          'MEDIUM',
          room.format,
          forced
        );
        room.phase = 'DELIVERED';
        room.lastOutcome = null;
        room.updatedAt = Date.now();
        broadcastRoom(room);
        return;
      }

      if (type === 'match:shot' && room.phase === 'DELIVERED' && room.activeDelivery) {
        const isBatterTurn =
          (playerRole === 'host' && room.batterIsHost) ||
          (playerRole === 'guest' && !room.batterIsHost);
        if (!isBatterTurn) return;

        const batTeam = getTeamById(room.batterIsHost ? room.players[0].teamId : room.players[1].teamId);
        const bowlTeam = getTeamById(room.batterIsHost ? room.players[1].teamId : room.players[0].teamId);
        const batter = batTeam.players[room.innings.strikerIndex];
        const bowler = bowlTeam.players[room.innings.currentBowlerIndex];
        const stadium = getStadiumById(room.stadiumId);

        const rawShot = String(data.shotType ?? 'STRAIGHT') as ShotType;
        const shotType: ShotType = ALLOWED_SHOTS.has(rawShot) ? rawShot : 'STRAIGHT';
        const rawDelta = data.timingDeltaSec;
        const timingDeltaSec =
          rawDelta === null || rawDelta === undefined
            ? null
            : clampFinite(rawDelta, 0, -0.35, 0.35);

        const pp = getPowerplayInfo(room.innings);
        const outcome = resolveBallOutcome({
          delivery: room.activeDelivery,
          shotType,
          timingDeltaSec,
          batter,
          bowler,
          stadium,
          weather: room.weather,
          pitch: room.pitch,
          format: room.format,
          freeHit: room.innings.freeHit,
          powerplayActive: pp.active,
          bouncersThisOver: room.innings.bouncersThisOver ?? 0,
        });

        room.innings = applyBallOutcome(room.innings, outcome, batTeam, bowlTeam, 10);
        room.lastOutcome = outcome;
        room.activeDelivery = null;
        room.updatedAt = Date.now();

        if (room.innings.isComplete) {
          if (room.inningsNum === 1) {
            room.firstInnings = room.innings;
            room.inningsNum = 2;
            room.batterIsHost = !room.batterIsHost;
            room.phase = 'INNINGS_BREAK';
          } else {
            room.phase = 'FINISHED';
          }
        } else {
          room.phase = 'BOWL_SELECT';
        }
        broadcastRoom(room, { eventOutcome: outcome });
        return;
      }

      if (type === 'match:startSecond' && room.phase === 'INNINGS_BREAK' && room.firstInnings) {
        const batTeam = getTeamById(room.batterIsHost ? room.players[0].teamId : room.players[1].teamId);
        const bowlTeam = getTeamById(room.batterIsHost ? room.players[1].teamId : room.players[0].teamId);
        room.innings = createInnings(batTeam, bowlTeam, room.overs * 6, room.firstInnings.runs + 1, room.format);
        room.phase = 'BOWL_SELECT';
        room.activeDelivery = null;
        room.lastOutcome = null;
        room.updatedAt = Date.now();
        broadcastRoom(room);
      }
    });

    ws.on('close', () => {
      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      if (playerRole === 'host') room.players[0].connected = false;
      if (playerRole === 'guest' && room.players[1]) room.players[1].connected = false;
      if (!room.players[0].connected && (!room.players[1] || !room.players[1].connected)) {
        rooms.delete(currentRoomCode);
      } else {
        broadcastRoom(room);
      }
    });
  });

  // Periodically prune abandoned rooms older than 30 minutes
  setInterval(() => {
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.updatedAt < cutoff) rooms.delete(code);
    }
  }, 60 * 1000).unref();

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`318 server listening on http://localhost:${PORT}`);
  });
}

startServer();

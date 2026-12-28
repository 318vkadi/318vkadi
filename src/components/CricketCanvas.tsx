import React, { useEffect, useRef } from 'react';
import type {
  BallOutcome,
  DeliverySpec,
  PitchType,
  Player,
  ShotType,
  Stadium,
  Team,
  WeatherType,
} from '../game/types';
import { sampleDeliveryPosition } from '../game/physics';

export interface CanvasPhaseState {
  phase: 'TITLE' | 'READY' | 'RUNUP' | 'FLIGHT' | 'RESULT' | 'TRACKING';
  delivery: DeliverySpec | null;
  outcome: BallOutcome | null;
  stadium: Stadium;
  weather: WeatherType;
  pitch: PitchType;
  battingTeam: Team;
  bowlingTeam: Team;
  striker: Player;
  bowler: Player;
  lastShotType: ShotType;
  isUserBowling: boolean;
  /** Live bowling marker aimed by user or AI */
  bowlTarget: { line: number; length: number };
  /** Signal counter incremented whenever a new delivery launches */
  deliverySeq: number;
  /** Signal counter incremented whenever batter swings */
  swingSeq: number;
  /** Timestamp when ball reaches popping crease for timing feedback */
  targetDurationMs: number;
  /** Callback fired with timingDeltaSec if ball arrives unhit (null = leave) */
  onBallPassed?: () => void;
  /** Callback fired when shot tracking/result animation finishes */
  onResultComplete?: () => void;
  /** Callback fired when user swipes or taps directly on the pitch canvas */
  onSwipeShot?: (shot: ShotType) => void;
  /** Ref exposed so parent controls can read exact flight timing delta */
  timingRef: React.MutableRefObject<{
    getDeltaSec: () => number | null;
    inWindow: () => boolean;
    triggerSwing: (shot: ShotType) => void;
  }>;
  /** Expose live game state on body for testing */
  isPaused: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface FielderPos {
  angleDeg: number;
  radiusNorm: number; // 0.35 .. 0.92
  label: string;
}

const BASE_FIELDERS: FielderPos[] = [
  { angleDeg: -145, radiusNorm: 0.32, label: 'WK' },
  { angleDeg: 138, radiusNorm: 0.34, label: 'Slip' },
  { angleDeg: 78, radiusNorm: 0.48, label: 'Point' },
  { angleDeg: 42, radiusNorm: 0.54, label: 'Cover' },
  { angleDeg: 15, radiusNorm: 0.48, label: 'Mid-Off' },
  { angleDeg: -18, radiusNorm: 0.48, label: 'Mid-On' },
  { angleDeg: -52, radiusNorm: 0.58, label: 'Mid-Wkt' },
  { angleDeg: -96, radiusNorm: 0.55, label: 'Sq Leg' },
  { angleDeg: 32, radiusNorm: 0.86, label: 'Long-Off' },
  { angleDeg: -38, radiusNorm: 0.88, label: 'Deep Mid' },
];

const PARTICLE_POOL_SIZE = 140;

export const CricketCanvas: React.FC<CanvasPhaseState> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef<CanvasPhaseState>(props);
  propsRef.current = props;

  // Mutable simulation state completely decoupled from React reconciliation
  const simRef = useRef({
    runupT: 0,
    flightT: 0,
    flightActive: false,
    flightElapsedSec: 0,
    flightDurationSec: 0.88,
    hasBouncedSound: false,
    swingTimer: 0,
    swingShot: 'STRAIGHT' as ShotType,
    hasSwungThisBall: false,
    passedFired: false,
    resultTimer: 0,
    resultDuration: 2.0,
    resultDoneFired: false,
    stumpBreakT: 0,
    hitstop: 0,
    trauma: 0,
    lastDeliverySeq: -1,
    lastSwingSeq: -1,
    clock: 0,
    bannerText: '',
    bannerSub: '',
    bannerColor: '#eab826',
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#fff',
      gravity: 120,
    })),
    pCursor: 0,
    rainDrops: Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.6 + Math.random() * 0.55,
      len: 10 + Math.random() * 14,
    })),
    clouds: Array.from({ length: 5 }, (_, i) => ({
      x: i * 0.24,
      y: 0.05 + (i % 3) * 0.05,
      w: 0.14 + (i % 2) * 0.08,
      speed: 0.008 + (i % 3) * 0.004,
    })),
    bgCanvas: null as HTMLCanvasElement | null,
    bgKey: '',
    ovalCanvas: null as HTMLCanvasElement | null,
    ovalKey: '',
    impactFlash: 0,
    impactColor: '#fff7d6',
    umpireSignal: 'NONE' as 'NONE' | 'OUT' | 'FOUR' | 'SIX' | 'WIDE',
  });

  // Wire imperative timing hook so tap/key shots read sub-frame accurate timing!
  useEffect(() => {
    props.timingRef.current = {
      getDeltaSec: () => {
        const s = simRef.current;
        if (!s.flightActive || s.hasSwungThisBall) return null;
        if (s.flightElapsedSec < s.flightDurationSec * 0.36) return null;
        return s.flightElapsedSec - s.flightDurationSec;
      },
      inWindow: () => {
        const s = simRef.current;
        return s.flightActive && !s.hasSwungThisBall && s.flightElapsedSec >= s.flightDurationSec * 0.36;
      },
      triggerSwing: (shot: ShotType) => {
        const s = simRef.current;
        s.swingTimer = 0.42;
        s.swingShot = shot;
        s.hasSwungThisBall = true;
      },
    };
  }, [props.timingRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spawnBurst = (
      x: number,
      y: number,
      count: number,
      color: string,
      speed: number,
      gravity = 160,
      size = 4
    ) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const p = s.particles[s.pCursor];
        s.pCursor = (s.pCursor + 1) % PARTICLE_POOL_SIZE;
        const ang = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.85);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(ang) * mag;
        p.vy = Math.sin(ang) * mag - speed * 0.35;
        p.life = 0;
        p.maxLife = 0.4 + Math.random() * 0.55;
        p.size = size * (0.6 + Math.random() * 0.8);
        p.color = color;
        p.gravity = gravity;
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const p = propsRef.current;
      const s = simRef.current;

      if (p.isPaused) {
        return;
      }

      // Sync new delivery start
      if (p.deliverySeq !== s.lastDeliverySeq) {
        s.lastDeliverySeq = p.deliverySeq;
        s.runupT = 0;
        s.flightT = 0;
        s.flightElapsedSec = 0;
        s.flightDurationSec = Math.max(0.88, Math.min(1.68, p.targetDurationMs / 1000));
        s.flightActive = false;
        s.hasBouncedSound = false;
        s.hasSwungThisBall = false;
        s.passedFired = false;
        s.resultTimer = 0;
        s.resultDoneFired = false;
        s.stumpBreakT = 0;
        s.impactFlash = 0;
        s.umpireSignal = 'NONE';
        s.bannerText = '';
        s.bannerSub = '';
      }

      // Sync swing animation & outcome juice
      if (p.swingSeq !== s.lastSwingSeq) {
        s.lastSwingSeq = p.swingSeq;
        s.swingTimer = 0.45;
        s.swingShot = p.lastShotType;
        s.resultTimer = 0;
        s.resultDoneFired = false;
        const rect = canvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;

        if (p.outcome) {
          if (p.outcome.isBoundarySix) {
            s.hitstop = 0.065;
            s.trauma = 0.72;
            s.impactFlash = 1.0;
            s.impactColor = '#fde047';
            s.umpireSignal = 'SIX';
            s.bannerText = 'SIX!';
            s.bannerSub = `${p.outcome.landingDistMeters}m · ${p.outcome.timing}`;
            s.bannerColor = '#eab826';
            s.resultDuration = 2.3;
            spawnBurst(w * 0.5, h * 0.7, 30, '#f5c542', 260, 200, 5);
            spawnBurst(w * 0.5, h * 0.35, 24, p.battingTeam.primaryColor, 220, 90, 5);
          } else if (p.outcome.isBoundaryFour) {
            s.hitstop = 0.045;
            s.trauma = 0.48;
            s.impactFlash = 0.9;
            s.impactColor = '#6ee7b7';
            s.umpireSignal = 'FOUR';
            s.bannerText = 'FOUR!';
            s.bannerSub = `${p.outcome.timing} timing`;
            s.bannerColor = '#34d399';
            s.resultDuration = 2.05;
            spawnBurst(w * 0.5, h * 0.72, 20, '#fef3c7', 190, 180, 4);
          } else if (p.outcome.isWicket) {
            s.hitstop = 0.07;
            s.trauma = 0.85;
            s.stumpBreakT = 0.01;
            s.impactFlash = 1.0;
            s.impactColor = '#fb7185';
            s.umpireSignal = 'OUT';
            s.bannerText = p.outcome.dismissal === 'BOWLED' ? 'BOWLED!' : p.outcome.dismissal === 'LBW' ? 'OUT! LBW' : 'CAUGHT!';
            s.bannerSub = p.outcome.caughtBy ? `by ${p.outcome.caughtBy}` : 'Wicket!';
            s.bannerColor = '#f43f5e';
            s.resultDuration = 2.35;
            spawnBurst(w * 0.5, h * 0.76, 28, '#e7c68b', 220, 260, 4.5);
          } else if (p.outcome.extraType === 'WIDE') {
            s.umpireSignal = 'WIDE';
            s.bannerText = 'WIDE';
            s.bannerSub = '+1 extra';
            s.bannerColor = '#60a5fa';
            s.resultDuration = 1.4;
          } else if (p.outcome.extraType === 'NO_BALL') {
            s.bannerText = 'NO BALL';
            s.bannerSub = 'Free Hit Next!';
            s.bannerColor = '#fb923c';
            s.resultDuration = 1.65;
          } else {
            if (p.outcome.timing !== 'MISS') {
              s.impactFlash = 0.65;
              s.impactColor = '#fef9c3';
            }
            s.bannerText = p.outcome.runs === 0 ? 'DOT' : `${p.outcome.runs} RUN${p.outcome.runs > 1 ? 'S' : ''}`;
            s.bannerSub = p.outcome.timing !== 'MISS' ? `${p.outcome.timing}` : '';
            s.bannerColor = p.outcome.runs > 0 ? '#f6f3ea' : '#94a3b8';
            s.resultDuration = 1.55;
            if (p.outcome.timing === 'EDGE') {
              spawnBurst(w * 0.5, h * 0.73, 10, '#f8fafc', 120, 160, 3);
            }
          }
        }
      }

      // Tick clocks
      s.clock += dt;
      s.trauma = Math.max(0, s.trauma - dt * 1.9);
      const simDt = s.hitstop > 0 ? 0 : dt;
      if (s.hitstop > 0) s.hitstop = Math.max(0, s.hitstop - dt);
      if (s.swingTimer > 0) s.swingTimer = Math.max(0, s.swingTimer - dt);
      if (s.impactFlash > 0) s.impactFlash = Math.max(0, s.impactFlash - dt * 3.8);
      if (s.stumpBreakT > 0) s.stumpBreakT += dt;

      // Advance simulation phases
      if (p.phase === 'RUNUP') {
        s.runupT = Math.min(1, s.runupT + simDt * 1.45);
        s.flightActive = false;
      } else if (p.phase === 'FLIGHT') {
        if (!s.flightActive) s.flightActive = true;
        s.flightElapsedSec += simDt;
        s.flightT = s.flightElapsedSec / Math.max(0.6, s.flightDurationSec);

        if (p.delivery && s.flightT >= p.delivery.pitchBounceT && !s.hasBouncedSound) {
          s.hasBouncedSound = true;
          const rect = canvas.getBoundingClientRect();
          const bp = projectPitchPoint(rect.width, rect.height, p.delivery.line, 1 - p.delivery.pitchBounceT);
          spawnBurst(bp.x, bp.y, 7, '#d8be8c', 70, 140, 2.5);
        }

        if (s.flightT >= 1.38 && !s.passedFired && !s.hasSwungThisBall) {
          s.passedFired = true;
          s.flightActive = false;
          p.onBallPassed?.();
        }
      } else if (p.phase === 'RESULT' || p.phase === 'TRACKING') {
        s.flightActive = false;
        s.resultTimer += simDt;
        if (s.resultTimer >= s.resultDuration && !s.resultDoneFired) {
          s.resultDoneFired = true;
          p.onResultComplete?.();
        }
      }

      // Render frame
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.save();

      // Decaying camera shake
      if (s.trauma > 0) {
        const shake = s.trauma * s.trauma * 11;
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      const showOvalTracking =
        (p.phase === 'RESULT' || p.phase === 'TRACKING') &&
        p.outcome &&
        p.outcome.exitSpeed > 8 &&
        !p.outcome.isWicket &&
        s.resultTimer > 0.22;

      if (showOvalTracking && p.outcome) {
        drawOutfieldTracking(ctx, w, h, p, s, simDt);
      } else {
        drawClassicPitchView(ctx, w, h, p, s);
      }

      // Weather rain streaks overlay
      if (p.weather === 'DRIZZLE') {
        ctx.strokeStyle = 'rgba(220, 238, 255, 0.34)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (const r of s.rainDrops) {
          r.y += r.speed * dt * 1.4;
          r.x -= r.speed * dt * 0.22;
          if (r.y > 1.05) {
            r.y = -0.05;
            r.x = Math.random() * 1.15;
          }
          const rx = r.x * w;
          const ry = r.y * h;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 4, ry + r.len);
        }
        ctx.stroke();
      }

      // Update & draw pooled particles
      for (const pt of s.particles) {
        if (!pt.active) continue;
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          pt.active = false;
          continue;
        }
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Impact Banner (FOUR! / SIX! / BOWLED! / CAUGHT!)
      if (p.phase !== 'TITLE' && s.bannerText && s.resultTimer < s.resultDuration) {
        const pop = Math.min(1, s.resultTimer * 7);
        const fade = s.resultTimer > s.resultDuration - 0.35 ? (s.resultDuration - s.resultTimer) / 0.35 : 1;
        const scale = 0.72 + Math.sin(pop * Math.PI * 0.5) * 0.32;
        ctx.save();
        ctx.translate(w * 0.5, h * 0.27);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.max(0, Math.min(1, fade));
        ctx.textAlign = 'center';
        ctx.font = `800 ${Math.round(Math.min(w * 0.12, 82))}px "Barlow Condensed", sans-serif`;
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(10, 18, 13, 0.88)';
        ctx.strokeText(s.bannerText, 0, 0);
        ctx.fillStyle = s.bannerColor;
        ctx.fillText(s.bannerText, 0, 0);
        if (s.bannerSub) {
          ctx.font = `700 ${Math.round(Math.min(w * 0.036, 20))}px "Plus Jakarta Sans", sans-serif`;
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(10, 18, 13, 0.82)';
          ctx.strokeText(s.bannerSub, 0, 30);
          ctx.fillStyle = '#f6f3ea';
          ctx.fillText(s.bannerSub, 0, 30);
        }
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (propsRef.current.isUserBowling || propsRef.current.isPaused) return;
    touchStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !propsRef.current.onSwipeShot || propsRef.current.isUserBowling || propsRef.current.isPaused) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = 26;
    let shot: ShotType = 'STRAIGHT';
    if (absX >= threshold || absY >= threshold) {
      if (absX > absY) shot = dx < 0 ? 'LEFT' : 'RIGHT';
      else shot = dy < 0 ? 'LOFT' : 'DEFEND';
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(14);
    }
    propsRef.current.onSwipeShot(shot);
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="cricket-canvas"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        touchStartRef.current = null;
      }}
      className="block w-full h-full touch-none select-none cursor-crosshair"
    />
  );
};

// Perspective projection along the 22-yard pitch:
// depth = 0 is batter popping crease (bottom foreground); depth = 1 is bowler end (horizon).
function projectPitchPoint(w: number, h: number, lineX: number, depth: number) {
  const isPortrait = w < 540;
  const farY = isPortrait ? h * 0.34 : h * 0.36;
  const nearY = isPortrait ? h * 0.785 : h * 0.84;
  const farHalfW = isPortrait ? Math.min(w * 0.088, 42) : Math.min(w * 0.068, 56);
  const nearHalfW = isPortrait ? Math.min(w * 0.27, 128) : Math.min(w * 0.25, 220);

  // slight foreshortening curve
  const d = Math.max(-0.2, Math.min(1.15, depth));
  const persp = Math.pow(Math.max(0, 1 - d), 1.28);
  const y = farY + (nearY - farY) * persp;
  const halfW = farHalfW + (nearHalfW - farHalfW) * persp;
  const x = w * 0.5 + lineX * halfW;
  const scale = isPortrait ? 0.36 + 0.64 * persp : 0.32 + 0.68 * persp;
  return { x, y, halfW, scale };
}

function drawClassicPitchView(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: CanvasPhaseState,
  s: {
    clock: number;
    runupT: number;
    flightT: number;
    flightActive: boolean;
    swingTimer: number;
    swingShot: ShotType;
    stumpBreakT: number;
    clouds: { x: number; y: number; w: number; speed: number }[];
    bgCanvas: HTMLCanvasElement | null;
    bgKey: string;
    impactFlash: number;
    impactColor: string;
    umpireSignal: 'NONE' | 'OUT' | 'FOUR' | 'SIX' | 'WIDE';
  }
) {
  const horizonY = h * 0.335;
  const key = `${Math.round(w)}x${Math.round(h)}:${p.stadium.id}:${p.weather}:${p.pitch}:${p.battingTeam.primaryColor}`;
  const [standA, standB, standC] = p.stadium.standColors;
  const standTopY = horizonY - h * 0.085;

  if (!s.bgCanvas || s.bgKey !== key) {
    if (!s.bgCanvas) s.bgCanvas = document.createElement('canvas');
    s.bgCanvas.width = Math.max(1, Math.round(w));
    s.bgCanvas.height = Math.max(1, Math.round(h));
    s.bgKey = key;
    const bctx = s.bgCanvas.getContext('2d')!;

    // 1. Sky gradient tuned to stadium & weather
    const skyGrad = bctx.createLinearGradient(0, 0, 0, horizonY);
    if (p.weather === 'OVERCAST' || p.weather === 'DRIZZLE') {
      skyGrad.addColorStop(0, '#4f6270');
      skyGrad.addColorStop(0.65, '#899aa6');
      skyGrad.addColorStop(1, '#bcc8d0');
    } else if (p.stadium.skyTheme === 'night') {
      skyGrad.addColorStop(0, '#071222');
      skyGrad.addColorStop(0.65, '#12294a');
      skyGrad.addColorStop(1, '#26496e');
    } else if (p.stadium.skyTheme === 'dusk' || p.weather === 'DUSK_DEW') {
      skyGrad.addColorStop(0, '#1e2c4f');
      skyGrad.addColorStop(0.55, '#6e4e5c');
      skyGrad.addColorStop(1, '#d98f54');
    } else {
      skyGrad.addColorStop(0, '#1e69b5');
      skyGrad.addColorStop(0.68, '#5ea8e5');
      skyGrad.addColorStop(1, '#cbe6fb');
    }
    bctx.fillStyle = skyGrad;
    bctx.fillRect(0, 0, w, horizonY + 12);

    // Floodlight towers & glow (pre-baked once per stadium/weather change)
    const towerPositions = [0.14, 0.34, 0.66, 0.86];
    const lightsOn = p.stadium.skyTheme === 'night' || p.stadium.skyTheme === 'dusk' || p.weather === 'DUSK_DEW';
    towerPositions.forEach((tx) => {
      const x = tx * w;
      const baseY = horizonY - h * 0.05;
      const topY = h * 0.085;
      bctx.strokeStyle = 'rgba(200, 210, 220, 0.45)';
      bctx.lineWidth = 4;
      bctx.beginPath();
      bctx.moveTo(x, baseY);
      bctx.lineTo(x, topY);
      bctx.stroke();

      bctx.fillStyle = lightsOn ? '#fff7d6' : '#d8dde3';
      bctx.fillRect(x - 16, topY - 12, 32, 14);
      if (lightsOn) {
        const glow = bctx.createRadialGradient(x, topY, 4, x, topY, Math.min(w, h) * 0.22);
        glow.addColorStop(0, 'rgba(255, 245, 200, 0.52)');
        glow.addColorStop(0.35, 'rgba(255, 238, 175, 0.14)');
        glow.addColorStop(1, 'rgba(255, 238, 175, 0)');
        bctx.fillStyle = glow;
        bctx.beginPath();
        bctx.arc(x, topY, Math.min(w, h) * 0.22, 0, Math.PI * 2);
        bctx.fill();
      }
    });

    // 2. Curved Stadium Stands (taller sunlit bowl with architectural pillars)
    const bowlTopY = standTopY - h * 0.032;
    bctx.fillStyle = '#202b25';
    bctx.beginPath();
    bctx.moveTo(0, horizonY + 8);
    bctx.lineTo(0, bowlTopY + 18);
    bctx.quadraticCurveTo(w * 0.5, bowlTopY - 28, w, bowlTopY + 18);
    bctx.lineTo(w, horizonY + 8);
    bctx.closePath();
    bctx.fill();

    // Three vivid curved seating tiers
    [0, 1, 2].forEach((tier) => {
      const ty = bowlTopY + 16 + tier * 24;
      const tColor = tier === 0 ? standA : tier === 1 ? standB : standC;
      bctx.fillStyle = tColor;
      bctx.globalAlpha = 0.88;
      bctx.beginPath();
      bctx.moveTo(0, ty + 16);
      bctx.quadraticCurveTo(w * 0.5, ty - 22, w, ty + 16);
      bctx.lineTo(w, ty + 36);
      bctx.quadraticCurveTo(w * 0.5, ty - 2, 0, ty + 36);
      bctx.closePath();
      bctx.fill();
    });
    bctx.globalAlpha = 1;

    // Subtle vertical concrete stadium ribs for authentic architecture
    bctx.strokeStyle = 'rgba(255,255,255,0.16)';
    bctx.lineWidth = 2;
    for (let i = 1; i < 16; i++) {
      const rx = (i / 16) * w;
      const arch = Math.sin((i / 16) * Math.PI) * 20;
      bctx.beginPath();
      bctx.moveTo(rx, bowlTopY + 16 - arch);
      bctx.lineTo(rx, horizonY + 2);
      bctx.stroke();
    }

    // Cantilevered roof awning & fascia
    bctx.strokeStyle = '#e5e7eb';
    bctx.lineWidth = 5;
    bctx.beginPath();
    bctx.moveTo(0, bowlTopY + 16);
    bctx.quadraticCurveTo(w * 0.5, bowlTopY - 30, w, bowlTopY + 16);
    bctx.stroke();

    // Iconic Sight Screen straight behind bowler
    const ssW = Math.min(w * 0.145, 160);
    const ssH = Math.min(h * 0.09, 64);
    bctx.fillStyle = '#f8f6f0';
    bctx.fillRect(w * 0.5 - ssW / 2, horizonY - ssH + 6, ssW, ssH);
    bctx.strokeStyle = '#141d17';
    bctx.lineWidth = 2.6;
    bctx.strokeRect(w * 0.5 - ssW / 2, horizonY - ssH + 6, ssW, ssH);
    // Subtle screen louvers
    bctx.strokeStyle = 'rgba(0,0,0,0.08)';
    bctx.lineWidth = 1;
    for (let ly = 8; ly < ssH - 4; ly += 8) {
      bctx.beginPath();
      bctx.moveTo(w * 0.5 - ssW / 2 + 4, horizonY - ssH + 6 + ly);
      bctx.lineTo(w * 0.5 + ssW / 2 - 4, horizonY - ssH + 6 + ly);
      bctx.stroke();
    }

    // Boundary cushion board strip with crisp ink outline
    bctx.fillStyle = p.battingTeam.primaryColor;
    bctx.fillRect(0, horizonY - 2, w, 10);
    bctx.fillStyle = standC;
    bctx.fillRect(0, horizonY + 8, w, 4);
    bctx.strokeStyle = '#141d17';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(0, horizonY - 2);
    bctx.lineTo(w, horizonY - 2);
    bctx.moveTo(0, horizonY + 12);
    bctx.lineTo(w, horizonY + 12);
    bctx.stroke();

    // 3. Lush Mowed Turf Outfield
    const [turfDark, turfLight] = p.stadium.turfColors;
    const outfieldGrad = bctx.createLinearGradient(0, horizonY + 10, 0, h);
    outfieldGrad.addColorStop(0, turfDark);
    outfieldGrad.addColorStop(1, '#124f25');
    bctx.fillStyle = outfieldGrad;
    bctx.fillRect(0, horizonY + 10, w, h - horizonY);

    const stripeCount = 12;
    for (let i = 0; i < stripeCount; i++) {
      if (i % 2 === 0) continue;
      const t0 = i / stripeCount;
      const t1 = (i + 1) / stripeCount;
      bctx.fillStyle = turfLight;
      bctx.globalAlpha = 0.22;
      bctx.beginPath();
      bctx.moveTo(w * 0.1 + t0 * w * 0.8, horizonY + 12);
      bctx.lineTo(w * 0.1 + t1 * w * 0.8, horizonY + 12);
      bctx.lineTo(-w * 0.28 + t1 * w * 1.56, h);
      bctx.lineTo(-w * 0.28 + t0 * w * 1.56, h);
      bctx.closePath();
      bctx.fill();
    }
    bctx.globalAlpha = 1;

    // Inner 30-yard oval line
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    bctx.lineWidth = 2.4;
    bctx.beginPath();
    bctx.ellipse(w * 0.5, horizonY + (h - horizonY) * 0.36, w * 0.42, (h - horizonY) * 0.28, 0, 0, Math.PI * 2);
    bctx.stroke();

    // 4. Baked Clay Pitch
    const farLeft = projectPitchPoint(w, h, -1, 1.0);
    const farRight = projectPitchPoint(w, h, 1, 1.0);
    const nearLeft = projectPitchPoint(w, h, -1, -0.09);
    const nearRight = projectPitchPoint(w, h, 1, -0.09);
    const pitchGrad = bctx.createLinearGradient(0, farLeft.y, 0, nearLeft.y);
    if (p.pitch === 'GREEN') {
      pitchGrad.addColorStop(0, '#9fb07d');
      pitchGrad.addColorStop(1, '#c3b27e');
    } else if (p.pitch === 'DUSTY' || p.pitch === 'CRACKED') {
      pitchGrad.addColorStop(0, '#caa672');
      pitchGrad.addColorStop(1, '#e1c396');
    } else if (p.pitch === 'HARD') {
      pitchGrad.addColorStop(0, '#d8be90');
      pitchGrad.addColorStop(1, '#ecd6b0');
    } else {
      pitchGrad.addColorStop(0, '#c8aa7a');
      pitchGrad.addColorStop(1, '#dfc494');
    }
    bctx.fillStyle = pitchGrad;
    bctx.beginPath();
    bctx.moveTo(farLeft.x, farLeft.y);
    bctx.lineTo(farRight.x, farRight.y);
    bctx.lineTo(nearRight.x, nearRight.y);
    bctx.lineTo(nearLeft.x, nearLeft.y);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = '#141d17';
    bctx.lineWidth = 2.4;
    bctx.stroke();

    // Subtle pitch wear scuff marks near good length
    bctx.fillStyle = 'rgba(115, 88, 56, 0.12)';
    const scuff = projectPitchPoint(w, h, 0.08, 0.28);
    bctx.beginPath();
    bctx.ellipse(scuff.x, scuff.y, 34 * scuff.scale, 16 * scuff.scale, 0, 0, Math.PI * 2);
    bctx.fill();

    if (p.pitch === 'CRACKED' || p.pitch === 'DUSTY') {
      bctx.strokeStyle = 'rgba(92, 68, 42, 0.34)';
      bctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const cp = projectPitchPoint(w, h, Math.sin(i * 4.3) * 0.65, 0.16 + i * 0.12);
        bctx.beginPath();
        bctx.moveTo(cp.x - 14 * cp.scale, cp.y);
        bctx.lineTo(cp.x + 12 * cp.scale, cp.y + 6 * cp.scale);
        bctx.stroke();
      }
    }

    if (p.weather === 'DUSK_DEW') {
      bctx.fillStyle = 'rgba(200, 230, 255, 0.08)';
      bctx.fillRect(0, horizonY + 12, w, h - horizonY);
    }

    // Popping creases & wide lines
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    bctx.lineWidth = 2.6;
    const fCL = projectPitchPoint(w, h, -1.12, 0.92);
    const fCR = projectPitchPoint(w, h, 1.12, 0.92);
    bctx.beginPath();
    bctx.moveTo(fCL.x, fCL.y);
    bctx.lineTo(fCR.x, fCR.y);
    bctx.stroke();

    const nCL = projectPitchPoint(w, h, -1.12, 0.05);
    const nCR = projectPitchPoint(w, h, 1.12, 0.05);
    bctx.lineWidth = 3.4;
    bctx.beginPath();
    bctx.moveTo(nCL.x, nCL.y);
    bctx.lineTo(nCR.x, nCR.y);
    bctx.stroke();

    bctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    bctx.lineWidth = 1.6;
    [-0.78, 0.78].forEach((wl) => {
      const a = projectPitchPoint(w, h, wl, -0.04);
      const b = projectPitchPoint(w, h, wl, 0.14);
      bctx.beginPath();
      bctx.moveTo(a.x, a.y);
      bctx.lineTo(b.x, b.y);
      bctx.stroke();
    });

    // Subtle vignette pre-baked into backdrop
    const vig = bctx.createRadialGradient(w * 0.5, h * 0.52, Math.min(w, h) * 0.36, w * 0.5, h * 0.52, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,12,9,0.36)');
    bctx.fillStyle = vig;
    bctx.fillRect(0, 0, w, h);
  }

  // Single ultra-fast blit of cached stadium backdrop
  ctx.drawImage(s.bgCanvas, 0, 0, w, h);

  // Soft layered cumulus clouds (positioned gracefully in upper sky)
  const cloudAlpha = p.weather === 'OVERCAST' || p.weather === 'DRIZZLE' ? 0.42 : p.stadium.skyTheme === 'night' ? 0.1 : 0.46;
  ctx.fillStyle = `rgba(250, 252, 255, ${cloudAlpha})`;
  for (const c of s.clouds) {
    const cx = ((c.x + s.clock * c.speed) % 1.25 - 0.12) * w;
    const cy = Math.min(h * 0.18, c.y * h + 12);
    const cw = Math.min(180, c.w * w * 0.72);
    ctx.beginPath();
    ctx.arc(cx - cw * 0.28, cy + 4, cw * 0.16, 0, Math.PI * 2);
    ctx.arc(cx - cw * 0.08, cy - 6, cw * 0.22, 0, Math.PI * 2);
    ctx.arc(cx + cw * 0.15, cy - 2, cw * 0.18, 0, Math.PI * 2);
    ctx.arc(cx + cw * 0.34, cy + 6, cw * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated waving crowd flecks — cleanly skipping behind the central white sight screen!
  const ssHalfW = Math.min(w * 0.145, 160) * 0.56;
  const bowlTopY = standTopY - h * 0.032;
  const waveAmp = p.phase === 'RESULT' && (p.outcome?.isBoundarySix || p.outcome?.isBoundaryFour) ? 3.8 : 1.0;
  const crowdCols = 52;
  for (let i = 0; i < crowdCols; i++) {
    const cx = (i / crowdCols) * w + 6;
    if (Math.abs(cx - w * 0.5) < ssHalfW) continue;
    const archOffset = Math.sin((i / crowdCols) * Math.PI) * 18;
    const wave = Math.sin(s.clock * (2.3 + waveAmp * 1.1) + i * 0.55) * waveAmp;
    ctx.fillStyle = i % 4 === 0 ? p.battingTeam.primaryColor : i % 3 === 0 ? '#f6f3ea' : i % 2 === 0 ? '#eab826' : '#e29444';
    ctx.fillRect(cx, bowlTopY + 34 - archOffset + wave, 4.5, 4.5);
    ctx.fillStyle = i % 3 === 0 ? '#f6f3ea' : i % 2 === 0 ? p.battingTeam.primaryColor : '#d4a024';
    ctx.fillRect(cx + 5, bowlTopY + 52 - archOffset - wave * 0.65, 4.5, 4.5);
    ctx.fillRect(cx - 2, bowlTopY + 68 - archOffset + wave * 0.5, 4.5, 4.5);
  }

  const farLeft = projectPitchPoint(w, h, -1, 1.0);

  // 5. Distant Stick Cricket fielders with idle bounce & wicket/boundary reactions
  const fielderMood: 'ready' | 'cheer' | 'dismay' =
    p.phase === 'RESULT' && p.outcome?.isWicket
      ? 'cheer'
      : p.phase === 'RESULT' && (p.outcome?.isBoundarySix || p.outcome?.isBoundaryFour)
        ? 'dismay'
        : 'ready';
  BASE_FIELDERS.slice(2, 8).forEach((f, idx) => {
    const isPortrait = w < 540;
    const rad = ((f.angleDeg - 90) * Math.PI) / 180;
    const rawDx = Math.cos(rad) * w * (isPortrait ? 0.42 : 0.36);
    const fy = horizonY + 34 + Math.abs(Math.sin(rad)) * (h * (isPortrait ? 0.14 : 0.12)) + (idx % 2) * 8;
    const farY = isPortrait ? h * 0.34 : h * 0.36;
    const spanY = isPortrait ? h * 0.445 : h * 0.48;
    const depthEst = Math.max(0.1, Math.min(0.95, 1 - (fy - farY) / spanY));
    const pitchEdgeAtY = projectPitchPoint(w, h, 1, depthEst).halfW + 30;
    const sign = rawDx >= 0 ? 1 : -1;
    const fx = Math.max(18, Math.min(w - 18, w * 0.5 + sign * Math.max(Math.abs(rawDx), pitchEdgeAtY)));
    drawMiniFielder(ctx, fx, fy, p.bowlingTeam.primaryColor, p.bowlingTeam.accentColor, s.clock + idx * 0.85, fielderMood);
  });

  // Far-end Animated Stick Cricket Umpire standing clearly behind bowler's stumps
  const umpPt = projectPitchPoint(w, h, -0.02, 1.08);
  drawUmpire(ctx, umpPt.x, umpPt.y, s.umpireSignal, s.clock);

  // Far-end Stumps
  drawStumps(ctx, w * 0.5, farLeft.y + 2, 0.44, 0, '#f7e5b4');

  // 6. Bowler animated Stick Cricket run-up & windmill delivery action (clearly offset from umpire)
  const bowlDepth = p.phase === 'RUNUP' ? 1.12 - s.runupT * 0.2 : 0.96;
  const bowlPt = projectPitchPoint(w, h, 0.48, bowlDepth);
  drawBowler(
    ctx,
    bowlPt.x,
    bowlPt.y,
    bowlPt.scale * 1.48,
    p.bowlingTeam.primaryColor,
    p.bowlingTeam.accentColor,
    p.bowler.face.skinTone,
    p.phase === 'RUNUP' ? s.runupT : s.flightActive ? 1.0 : 0.15,
    s.clock,
    p.phase === 'FLIGHT' && s.flightT < 0.12
  );

  // 7. Interactive Bowling Aim Target Ring (when user is bowling)
  if (p.isUserBowling && p.phase === 'READY') {
    const tp = projectPitchPoint(w, h, p.bowlTarget.line, p.bowlTarget.length);
    const pulse = 1 + Math.sin(s.clock * 6) * 0.08;
    ctx.strokeStyle = '#151d17';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(tp.x, tp.y, 19 * tp.scale * pulse, 8.5 * tp.scale * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#eab826';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(tp.x, tp.y, 19 * tp.scale * pulse, 8.5 * tp.scale * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(234, 184, 38, 0.28)';
    ctx.fill();
  }

  // 8. Pitch-bounce Telegraph Marker + Classic Bold-Outlined Cricket Ball Flight
  if (p.delivery && (p.phase === 'FLIGHT' || p.phase === 'RUNUP')) {
    const d = p.delivery;
    const bouncePt = projectPitchPoint(w, h, d.line + d.swingFactor * 0.36, 1 - d.pitchBounceT);
    const ringAlpha = p.phase === 'RUNUP' ? 0.36 : Math.max(0.18, 1 - Math.max(0, s.flightT - d.pitchBounceT) * 2.4);
    ctx.strokeStyle = `rgba(21, 29, 23, ${ringAlpha * 0.6})`;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(bouncePt.x, bouncePt.y, 18 * bouncePt.scale, 8 * bouncePt.scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 224, 92, ${ringAlpha})`;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    if (p.phase === 'FLIGHT') {
      const sample = sampleDeliveryPosition(d, s.flightT);
      const bp = projectPitchPoint(w, h, sample.x, 1 - s.flightT);
      const ballScreenY = bp.y - sample.z * 32 * bp.scale;
      const ballRadius = Math.max(4, 11.2 * bp.scale);

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y, ballRadius * 0.98, ballRadius * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Comic speed streak trail
      for (let i = 1; i <= 4; i++) {
        const pt = Math.max(0, s.flightT - i * 0.028);
        const ps = sampleDeliveryPosition(d, pt);
        const pp = projectPitchPoint(w, h, ps.x, 1 - pt);
        ctx.fillStyle =
          p.stadium.skyTheme === 'night' || p.stadium.skyTheme === 'dusk'
            ? `rgba(255, 255, 255, ${0.32 - i * 0.065})`
            : `rgba(232, 58, 66, ${0.28 - i * 0.06})`;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y - ps.z * 32 * pp.scale, ballRadius * (1 - i * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }

      // Leather cricket ball with bold cartoon ink outline + spinning seam
      const ballGrad = ctx.createRadialGradient(
        bp.x - ballRadius * 0.32,
        ballScreenY - ballRadius * 0.32,
        1,
        bp.x,
        ballScreenY,
        ballRadius
      );
      ballGrad.addColorStop(0, p.stadium.skyTheme === 'night' || p.stadium.skyTheme === 'dusk' ? '#ffffff' : '#ff4d56');
      ballGrad.addColorStop(1, p.stadium.skyTheme === 'night' || p.stadium.skyTheme === 'dusk' ? '#cfd5da' : '#851015');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(bp.x, ballScreenY, ballRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#151d17';
      ctx.lineWidth = Math.max(1.2, ballRadius * 0.18);
      ctx.stroke();

      // Animated spinning seam
      const seamRot = s.clock * 14;
      ctx.strokeStyle = p.stadium.skyTheme === 'night' || p.stadium.skyTheme === 'dusk' ? '#c81d25' : '#fef9e7';
      ctx.lineWidth = Math.max(1, ballRadius * 0.17);
      ctx.beginPath();
      ctx.arc(bp.x, ballScreenY, ballRadius * 0.72, seamRot, seamRot + 2.2);
      ctx.stroke();

      // High-contrast Stick Cricket timing sweet-spot ring at the crease
      if (!p.isUserBowling && s.flightT > 0.32 && s.flightT < 1.28) {
        const distFromSweet = Math.abs(s.flightT - 1.0);
        const closeness = 1 - Math.min(1, distFromSweet / 0.68);
        const ringColor = distFromSweet <= 0.11 ? '#4ade80' : distFromSweet <= 0.24 ? '#facc15' : '#f8fafc';
        const creasePt = projectPitchPoint(w, h, sample.x, 0.02);
        const rx = 28 * (1.42 - closeness * 0.56);
        const ry = 12 * (1.42 - closeness * 0.56);
        ctx.save();
        ctx.globalAlpha = 0.38 + closeness * 0.62;
        ctx.strokeStyle = '#141d17';
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.ellipse(creasePt.x, creasePt.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 3.4;
        ctx.stroke();
        if (distFromSweet <= 0.11) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // 9. Foreground Stumps + Classic Stick Cricket Batter with Anticipation Backlift & Swoosh Swings
  const nearStumpPt = projectPitchPoint(w, h, 0, -0.02);
  drawStumps(ctx, nearStumpPt.x, nearStumpPt.y, 1.1, s.stumpBreakT, '#f7e5b4');

  const isLHB = p.striker.batHand === 'LHB';
  const batterSide = isLHB ? 0.34 : -0.34;
  const batterPt = projectPitchPoint(w, h, batterSide, 0.03);
  const backlift =
    p.phase === 'RUNUP'
      ? Math.min(1, s.runupT * 1.2)
      : p.phase === 'FLIGHT'
        ? 1.0
        : 0;
  drawBatter(
    ctx,
    batterPt.x,
    batterPt.y,
    batterPt.scale * 1.2,
    p.battingTeam.primaryColor,
    p.battingTeam.accentColor,
    p.striker.face.skinTone,
    isLHB,
    s.swingTimer > 0 ? 1 - s.swingTimer / 0.45 : 0,
    s.swingShot,
    backlift,
    s.clock
  );

  // Comic bat-ball contact starburst flash!
  if (s.impactFlash > 0) {
    drawStarburst(
      ctx,
      nearStumpPt.x + (isLHB ? 20 : -20),
      nearStumpPt.y - 74 * batterPt.scale,
      54 * (1.25 - s.impactFlash * 0.35),
      s.impactColor,
      s.impactFlash
    );
  }
}

function drawOutfieldTracking(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: CanvasPhaseState,
  s: {
    resultTimer: number;
    resultDuration: number;
    ovalCanvas: HTMLCanvasElement | null;
    ovalKey: string;
  },
  _dt: number
) {
  const outcome = p.outcome!;
  const progress = Math.min(1, Math.max(0, (s.resultTimer - 0.2) / (s.resultDuration - 0.35)));
  const easeOut = 1 - Math.pow(1 - progress, 2.2);

  const cx = w * 0.5;
  const cy = h * 0.52;
  const rx = Math.min(w * 0.44, h * 0.46 * 1.18);
  const ry = Math.min(h * 0.41, w * 0.36);

  const ovalKey = `${Math.round(w)}x${Math.round(h)}:${p.stadium.id}`;
  if (!s.ovalCanvas || s.ovalKey !== ovalKey) {
    if (!s.ovalCanvas) s.ovalCanvas = document.createElement('canvas');
    s.ovalCanvas.width = Math.max(1, Math.round(w));
    s.ovalCanvas.height = Math.max(1, Math.round(h));
    s.ovalKey = ovalKey;
    const octx = s.ovalCanvas.getContext('2d')!;

    octx.fillStyle = '#0e1913';
    octx.fillRect(0, 0, w, h);

    // Stadium stands outer bowl
    octx.fillStyle = p.stadium.standColors[0];
    octx.beginPath();
    octx.ellipse(cx, cy, rx * 1.16, ry * 1.18, 0, 0, Math.PI * 2);
    octx.fill();

    octx.fillStyle = p.stadium.standColors[1];
    octx.beginPath();
    octx.ellipse(cx, cy, rx * 1.09, ry * 1.1, 0, 0, Math.PI * 2);
    octx.fill();

    // Grass oval surface
    const [td, tl] = p.stadium.turfColors;
    const og = octx.createRadialGradient(cx, cy, 12, cx, cy, rx);
    og.addColorStop(0, tl);
    og.addColorStop(1, td);
    octx.fillStyle = og;
    octx.beginPath();
    octx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    octx.fill();

    // Boundary rope
    octx.strokeStyle = p.stadium.standColors[2];
    octx.lineWidth = 4;
    octx.beginPath();
    octx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
    octx.stroke();

    // 30-yard circle
    octx.strokeStyle = 'rgba(255,255,255,0.45)';
    octx.setLineDash([8, 6]);
    octx.lineWidth = 2;
    octx.beginPath();
    octx.ellipse(cx, cy, rx * 0.48, ry * 0.48, 0, 0, Math.PI * 2);
    octx.stroke();
    octx.setLineDash([]);

    // Central pitch rectangle with bold ink outline
    octx.fillStyle = '#e5c894';
    octx.strokeStyle = '#141d17';
    octx.lineWidth = 2.2;
    octx.fillRect(cx - 12, cy - ry * 0.16, 24, ry * 0.32);
    octx.strokeRect(cx - 12, cy - ry * 0.16, 24, ry * 0.32);
  }
  ctx.drawImage(s.ovalCanvas, 0, 0, w, h);

  // Target landing vector from crease toward shot azimuth
  const azRad = ((outcome.azimuthDeg - 90) * Math.PI) / 180;
  const distNorm = Math.min(1.06, outcome.landingDistMeters / p.stadium.boundaryMeters);
  const startX = cx;
  const startY = cy + ry * 0.12;
  const endX = cx + Math.cos(azRad) * rx * 0.94 * distNorm;
  const endY = cy + Math.sin(azRad) * ry * 0.94 * distNorm;

  // Chasing Fielders
  BASE_FIELDERS.forEach((f, idx) => {
    const fr = ((f.angleDeg - 90) * Math.PI) / 180;
    let fx = cx + Math.cos(fr) * rx * f.radiusNorm;
    let fy = cy + Math.sin(fr) * ry * f.radiusNorm;
    // Closest fielder sprints toward ball landing point
    if (idx > 0) {
      const dx = endX - fx;
      const dy = endY - fy;
      const d = Math.hypot(dx, dy);
      if (d < rx * 0.55) {
        fx += dx * easeOut * 0.68;
        fy += dy * easeOut * 0.68;
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 6, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cartoon Stick Cricket top-down fielder (cap + shoulders + ink outline)
    ctx.fillStyle = p.bowlingTeam.primaryColor;
    ctx.strokeStyle = '#141d17';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.bowlingTeam.accentColor;
    ctx.beginPath();
    ctx.arc(fx, fy - 2, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Glowing shot trail arc
  ctx.strokeStyle = outcome.isBoundarySix ? 'rgba(234,184,38,0.85)' : outcome.isBoundaryFour ? 'rgba(52,211,153,0.85)' : 'rgba(246,243,234,0.65)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  const curX = startX + (endX - startX) * easeOut;
  const curY = startY + (endY - startY) * easeOut;
  const heightArc = Math.sin(easeOut * Math.PI) * (outcome.isBoundarySix ? 95 : outcome.launchAngleDeg * 1.4);
  ctx.lineTo(curX, curY);
  ctx.stroke();

  // Ball ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(curX, curY, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Airborne Ball
  const ballR = 5.5 + (heightArc / 95) * 4.5;
  ctx.fillStyle = p.stadium.skyTheme === 'night' || p.stadium.skyTheme === 'dusk' ? '#ffffff' : '#d62828';
  ctx.beginPath();
  ctx.arc(curX, curY - heightArc, ballR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const spikes = 10;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.42;
    const ang = (i * Math.PI) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#141d17';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawUmpire(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  signal: 'NONE' | 'OUT' | 'FOUR' | 'SIX' | 'WIDE',
  clock: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.12, 1.12);
  const ink = '#141d17';

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs (black trousers with crisp outline)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.5, -18);
  ctx.lineTo(-4, -1);
  ctx.moveTo(3.5, -18);
  ctx.lineTo(4, -1);
  ctx.stroke();
  ctx.strokeStyle = '#242d35';
  ctx.lineWidth = 3.6;
  ctx.stroke();

  // Animated Arms (Classic Stick Cricket Umpire Signals!)
  const wave = Math.sin(clock * 11);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (signal === 'SIX') {
    ctx.moveTo(-6, -32);
    ctx.lineTo(-10, -52);
    ctx.moveTo(6, -32);
    ctx.lineTo(10, -52);
  } else if (signal === 'OUT') {
    ctx.moveTo(-6, -32);
    ctx.lineTo(-10, -22);
    ctx.moveTo(6, -32);
    ctx.lineTo(9, -54);
  } else if (signal === 'FOUR') {
    ctx.moveTo(-6, -32);
    ctx.lineTo(-10, -22);
    ctx.moveTo(6, -32);
    ctx.lineTo(18 + wave * 4, -30 + wave * 5);
  } else if (signal === 'WIDE') {
    ctx.moveTo(-6, -32);
    ctx.lineTo(-19, -32);
    ctx.moveTo(6, -32);
    ctx.lineTo(19, -32);
  } else {
    ctx.moveTo(-6, -32);
    ctx.lineTo(-9, -20);
    ctx.moveTo(6, -32);
    ctx.lineTo(9, -20);
  }
  ctx.stroke();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Crisp White Coat
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-7, -36, 14, 19, 3);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#d1a27c';
  ctx.beginPath();
  ctx.arc(0, -42, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Classic Wide-Brimmed White Sun Hat
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, -46.5, 9.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -47, 5, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawMiniFielder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  primary: string,
  accent: string,
  phaseClock: number,
  mood: 'ready' | 'cheer' | 'dismay'
) {
  const ink = '#141d17';
  const hop = mood === 'cheer' ? Math.abs(Math.sin(phaseClock * 10)) * 7 : Math.sin(phaseClock * 3.4) * 1.4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.12, 1.12);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);

  // Stick Cricket bold-outlined crouched legs
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(-3.5, -10);
  ctx.lineTo(-6.5, -5);
  ctx.lineTo(-6, -0.5);
  ctx.moveTo(3.5, -10);
  ctx.lineTo(6.5, -5);
  ctx.lineTo(6, -0.5);
  ctx.stroke();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Animated Arms (ready, cheering wicket, or dismay on boundary)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  if (mood === 'cheer') {
    ctx.moveTo(-6, -18);
    ctx.lineTo(-11, -30);
    ctx.moveTo(6, -18);
    ctx.lineTo(11, -30);
  } else if (mood === 'dismay') {
    ctx.moveTo(-6, -18);
    ctx.lineTo(-9, -26);
    ctx.lineTo(-4, -27);
    ctx.moveTo(6, -18);
    ctx.lineTo(9, -26);
    ctx.lineTo(4, -27);
  } else {
    ctx.moveTo(-6, -17);
    ctx.lineTo(-10.5, -10.5);
    ctx.moveTo(6, -17);
    ctx.lineTo(10.5, -10.5);
  }
  ctx.stroke();
  ctx.strokeStyle = '#c8956c';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Torso with bold ink outline
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-6.5, -21, 13, 12, 3.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(-5.5, -16.5, 11, 2.5);

  // Oversized readable cartoon head & cap visor
  ctx.fillStyle = '#c8956c';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, -25.5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(0, -27, 5.2, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-5.5, -27.5, 11, 2.2);

  ctx.restore();
}

function drawStumps(ctx: CanvasRenderingContext2D, cx: number, y: number, scale: number, breakT: number, color: string) {
  const h = 70 * scale;
  const gap = 12.5 * scale;
  const sw = 6.2 * scale;
  const ink = '#141d17';

  ctx.save();
  [-1, 0, 1].forEach((idx) => {
    ctx.save();
    const sx = cx + idx * gap;
    ctx.translate(sx, y);
    if (breakT > 0) {
      const ang = (idx === -1 ? -0.78 : idx === 0 ? 0.18 : 0.85) * Math.min(1, breakT * 4.6);
      ctx.rotate(ang);
      ctx.translate(idx * breakT * 36 * scale, -breakT * 24 * scale);
    }
    ctx.fillStyle = color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, 2.2 * scale);
    ctx.beginPath();
    ctx.roundRect(-sw / 2, -h, sw, h, 2 * scale);
    ctx.fill();
    ctx.stroke();
    // Side shade stripe
    ctx.fillStyle = 'rgba(130, 95, 42, 0.35)';
    ctx.fillRect(0, -h + 2 * scale, sw / 2 - 1, h - 3 * scale);
    ctx.restore();
  });

  // Bails with bold cartoon outline
  if (breakT <= 0) {
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, 1.8 * scale);
    ctx.beginPath();
    ctx.roundRect(cx - gap - sw / 2, y - h - 4.5 * scale, gap * 2 + sw, 5 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
  } else {
    const fly = Math.min(1.5, breakT);
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8 * scale;
    ctx.save();
    ctx.translate(cx - gap * 0.5 - fly * 58 * scale, y - h - fly * 78 * scale + fly * fly * 135 * scale);
    ctx.rotate(fly * 13);
    ctx.beginPath();
    ctx.roundRect(-7 * scale, -2.5 * scale, 14 * scale, 5 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(cx + gap * 0.5 + fly * 66 * scale, y - h - fly * 92 * scale + fly * fly * 145 * scale);
    ctx.rotate(-fly * 15);
    ctx.beginPath();
    ctx.roundRect(-7 * scale, -2.5 * scale, 14 * scale, 5 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBowler(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  primary: string,
  accent: string,
  skin: string,
  runupPhase: number,
  clock: number,
  justReleased: boolean
) {
  const ink = '#141d17';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const running = runupPhase > 0.16 && runupPhase < 0.99;
  const stride = Math.sin(runupPhase * Math.PI * 7 + clock * (running ? 0 : 2)) * (running ? 13 : 1.5);
  const bob = running ? Math.abs(Math.sin(runupPhase * Math.PI * 7)) * 6 : Math.sin(clock * 2.8) * 1.2;
  // Classic Stick Cricket full windmill bowling arm rotation!
  const armAngle =
    runupPhase < 0.16
      ? -0.3 + Math.sin(clock * 3) * 0.15
      : runupPhase < 0.99
        ? -Math.PI * 0.2 - runupPhase * Math.PI * 2.15
        : -0.9;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Bold-outlined Stick Cricket pumping legs
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-4, -29);
  ctx.lineTo(-8 - stride * 0.7, -14);
  ctx.lineTo(-7 - stride * 0.9, -2);
  ctx.moveTo(4, -29);
  ctx.lineTo(8 + stride * 0.7, -14);
  ctx.lineTo(7 + stride * 0.9, -2);
  ctx.stroke();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 5.8;
  ctx.stroke();

  // Leading non-bowling arm
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8.2;
  ctx.beginPath();
  ctx.moveTo(-10, -49);
  ctx.lineTo(-17, -62 + (running ? Math.sin(runupPhase * Math.PI * 5) * 10 : 12));
  ctx.stroke();
  ctx.strokeStyle = skin;
  ctx.lineWidth = 4.4;
  ctx.stroke();

  // Torso with bold cartoon outline
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-12, -55, 24, 30, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(-10.5, -45, 21, 5.5);

  // Windmill bowling arm arc
  ctx.save();
  ctx.translate(11, -50);
  ctx.rotate(armAngle);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -28);
  ctx.stroke();
  ctx.strokeStyle = skin;
  ctx.lineWidth = 4.6;
  ctx.stroke();
  if (runupPhase < 0.97) {
    ctx.fillStyle = '#e11d2a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -29, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Subtle comic release burst
  if (justReleased) {
    drawStarburst(ctx, 14, -76, 16, '#fef08a', 0.9);
  }

  // Oversized readable head & hair with crisp ink outline
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -66, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b1512';
  ctx.beginPath();
  ctx.arc(0, -69, 10.2, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawBatter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  primary: string,
  accent: string,
  skin: string,
  isLHB: boolean,
  swingProg: number,
  shot: ShotType,
  backlift: number,
  clock: number
) {
  const ink = '#141d17';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(isLHB ? -scale : scale, scale);

  // Classic Stick Cricket idle bat-tap on the crease!
  const isIdle = swingProg <= 0 && backlift <= 0.05;
  const tapCycle = Math.max(0, Math.sin(clock * 4.8));
  const tapLift = isIdle ? tapCycle * 0.24 : 0;
  const idleBob = swingProg > 0 ? 0 : Math.sin(clock * 3.4) * 2.4 + (isIdle ? tapCycle * 1.4 : 0);
  ctx.translate(0, idleBob);

  // Dynamic body lunge / shift per shot!
  let lungeX = 0;
  let torsoLean = 0.07;
  if (swingProg > 0) {
    const ease = Math.sin(swingProg * Math.PI);
    if (shot === 'LEFT') {
      lungeX = -ease * 18;
      torsoLean = -ease * 0.24;
    } else if (shot === 'RIGHT') {
      lungeX = ease * 20;
      torsoLean = ease * 0.22;
    } else if (shot === 'LOFT') {
      lungeX = ease * 10;
      torsoLean = -ease * 0.22;
    } else if (shot === 'DEFEND') {
      lungeX = ease * 8;
      torsoLean = ease * 0.14;
    } else {
      lungeX = ease * 12;
      torsoLean = ease * 0.16;
    }
  } else if (backlift > 0) {
    torsoLean = 0.07 - backlift * 0.08;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(8 + lungeX * 0.4, 5, 42, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(lungeX, 0);

  // Crisp cartoon shoes with bold ink outlines
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(-18, 2, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(19 + (swingProg > 0 && shot === 'RIGHT' ? 8 : 0), 2, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Iconic bold-outlined white batting pads (bent Stick Cricket crouch)
  ctx.fillStyle = '#f8f6f0';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  // Back pad
  ctx.beginPath();
  ctx.roundRect(-25, -62, 18, 62, 7);
  ctx.fill();
  ctx.stroke();
  // Front pad
  ctx.beginPath();
  ctx.roundRect(5 + (swingProg > 0 && shot === 'RIGHT' ? 6 : 0), -60, 19, 60, 7);
  ctx.fill();
  ctx.stroke();
  // Knee roll ribs
  ctx.strokeStyle = 'rgba(20, 29, 23, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-23, -40);
  ctx.lineTo(-9, -40);
  ctx.moveTo(-23, -32);
  ctx.lineTo(-9, -32);
  ctx.moveTo(7 + (swingProg > 0 && shot === 'RIGHT' ? 6 : 0), -38);
  ctx.lineTo(22 + (swingProg > 0 && shot === 'RIGHT' ? 6 : 0), -38);
  ctx.moveTo(7 + (swingProg > 0 && shot === 'RIGHT' ? 6 : 0), -30);
  ctx.lineTo(22 + (swingProg > 0 && shot === 'RIGHT' ? 6 : 0), -30);
  ctx.stroke();

  // Tapered athletic torso with rounded shoulder caps & Stick Cricket bold ink outline
  ctx.save();
  ctx.rotate(torsoLean);
  // Subtle trailing back elbow sleeve peek for depth
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-34, -110, 14, 28, 7);
  ctx.fill();
  ctx.stroke();

  // Main athletic jersey torso
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-22, -57);
  ctx.lineTo(22, -57);
  ctx.quadraticCurveTo(30, -90, 30, -108);
  ctx.quadraticCurveTo(28, -121, 14, -122);
  ctx.lineTo(-14, -122);
  ctx.quadraticCurveTo(-28, -121, -30, -108);
  ctx.quadraticCurveTo(-30, -90, -22, -57);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Jersey team diagonal chest band & crisp shoulder trim
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-26, -102);
  ctx.lineTo(26, -94);
  ctx.lineTo(25, -83);
  ctx.lineTo(-24, -91);
  ctx.closePath();
  ctx.fill();
  // Subtle side shading for cartoon volume
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(-22, -58);
  ctx.lineTo(-9, -58);
  ctx.lineTo(-14, -120);
  ctx.quadraticCurveTo(-26, -118, -28, -106);
  ctx.closePath();
  ctx.fill();
  // Crisp collar
  ctx.fillStyle = '#f8f6f0';
  ctx.beginPath();
  ctx.roundRect(-10, -124, 20, 8, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Compute bat rotation for Idle Tap -> Backlift Anticipation -> Full Stick Cricket Follow-Through!
  let batRot = 0.24 - tapLift - backlift * 0.72;
  let pivotX = 22;
  let pivotY = -78 - backlift * 12;
  if (swingProg > 0) {
    const ease = Math.sin(swingProg * Math.PI);
    const follow = swingProg < 0.5 ? ease : 1 - Math.pow((swingProg - 0.5) * 2, 2) * 0.35;
    if (shot === 'LOFT') {
      batRot = -0.45 - follow * 2.55;
      pivotY = -88;
    } else if (shot === 'LEFT') {
      batRot = -0.4 - follow * 2.15;
      pivotX = 12 - follow * 14;
      pivotY = -86;
    } else if (shot === 'RIGHT') {
      batRot = -0.3 + follow * 1.95;
      pivotX = 26 + follow * 6;
    } else if (shot === 'DEFEND') {
      batRot = -0.05 + follow * 0.28;
      pivotY = -72;
    } else {
      batRot = -0.45 - follow * 1.75;
    }
  }

  // Bat + Gloves + Comic Swoosh Arc
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(batRot);

  // Iconic Stick Cricket bold white/gold comic swoosh ribbon arc!
  if (swingProg > 0.06 && swingProg < 0.8 && shot !== 'DEFEND') {
    const smearAlpha = Math.max(0, 1 - Math.abs(swingProg - 0.38) / 0.42) * 0.72;
    ctx.strokeStyle = shot === 'LOFT' ? `rgba(253, 224, 71, ${smearAlpha})` : `rgba(255, 255, 255, ${smearAlpha})`;
    ctx.lineWidth = shot === 'LOFT' ? 28 : 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 62, -0.58, 0.72);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${smearAlpha * 0.9})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 74, -0.45, 0.55);
    ctx.stroke();
  }

  // Outlined Stick Cricket arms connecting shoulder to batting gloves
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-7, -25);
  ctx.lineTo(0, 2);
  ctx.stroke();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 9;
  ctx.stroke();

  // Bat handle
  ctx.fillStyle = '#222831';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-4.5, -3, 9, 27, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(-3.5, 6, 7, 10);

  // Batting gloves gripping handle
  ctx.fillStyle = '#f8f5ec';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 6, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Classic English Willow Bat Blade with bold Stick Cricket ink outline
  ctx.fillStyle = '#e8c484';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-10, 22, 20, 68, 4.5);
  ctx.fill();
  ctx.stroke();
  // Spine highlight + sticker band
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.fillRect(-2.5, 25, 5, 62);
  ctx.fillStyle = accent;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-8.5, 36, 17, 15);
  ctx.strokeRect(-8.5, 36, 17, 15);
  ctx.restore();

  // Neck & Oversized Readable Head + Classic Rear Helmet Shell
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.fillRect(-6, -126, 12, 14);
  ctx.strokeRect(-6, -126, 12, 14);
  ctx.beginPath();
  ctx.arc(0, -140, 17.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Team Helmet dome + rear neck guard + glossy Stick Cricket highlight + bold ink outline
  ctx.fillStyle = primary;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -143, 21.5, Math.PI * 0.9, Math.PI * 0.1, false);
  ctx.quadraticCurveTo(18, -126, 15, -124);
  ctx.lineTo(-15, -124);
  ctx.quadraticCurveTo(-18, -126, -20.5, -136);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Lower neck-guard vent accent bar
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(-14.5, -130, 29, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  // Helmet glossy rounded highlight arc (iconic Stick Cricket shine)
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -143, 14.5, Math.PI * 1.18, Math.PI * 1.62);
  ctx.stroke();

  ctx.restore();
}

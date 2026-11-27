export interface BoatSpec { id: string; name: string; tag: string; maxSpeed: number; accel: number; turn: number; grip: number; sonar: number; color: string; }
export const BOATS: BoatSpec[] = [
  { id: "police", name: "Brigade Fluviale Interceptor", tag: "BALANCED", maxSpeed: 420, accel: 380, turn: 2.8, grip: 0.9, sonar: 1, color: "#1a2f6b" },
  { id: "zodiac", name: "Zodiac Recon", tag: "HIGH DRIFT / SPEED", maxSpeed: 500, accel: 450, turn: 3.2, grip: 0.75, sonar: 0.8, color: "#ffd400" },
  { id: "hydrofoil", name: "Sophia's Hydrofoil", tag: "EXTENDED SONAR", maxSpeed: 390, accel: 340, turn: 2.6, grip: 0.92, sonar: 1.8, color: "#00e0ff" },
];
export interface Input { steer: number; throttle: number; drift: boolean; boost: boolean; }
export interface Boat { x: number; y: number; angle: number; vx: number; vy: number; boost: number; }
export interface Rect { x: number; y: number; w: number; h: number; }

export function updateBoat(b: Boat, inp: Input, s: BoatSpec, dt: number) {
  const speed = Math.hypot(b.vx, b.vy);
  b.angle += inp.steer * s.turn * dt * Math.min(1, speed / 120 + 0.3) * (inp.drift ? 1.4 : 1);
  const boosting = inp.boost && b.boost > 0;
  if (boosting) b.boost = Math.max(0, b.boost - dt * 0.5); else b.boost = Math.min(1, b.boost + dt * 0.08);
  const acc = s.accel * inp.throttle * (boosting ? 1.8 : 1);
  b.vx += Math.cos(b.angle) * acc * dt; b.vy += Math.sin(b.angle) * acc * dt;
  const fx = Math.cos(b.angle), fy = Math.sin(b.angle);
  const fwd = b.vx * fx + b.vy * fy, lat = -b.vx * fy + b.vy * fx;
  const grip = inp.drift ? 0.25 : s.grip;
  const nl = lat * Math.pow(1 - grip, dt * 10);
  b.vx = fx * fwd - fy * nl; b.vy = fy * fwd + fx * nl;
  const drag = Math.pow(0.6, dt);
  b.vx *= drag; b.vy *= drag;
  const max = s.maxSpeed * (boosting ? 1.5 : 1);
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
  b.x += b.vx * dt; b.y += b.vy * dt;
}

export function collideRects(b: Boat, rects: Rect[], r: number): boolean {
  let hit = false;
  for (const q of rects) {
    const cx = Math.max(q.x, Math.min(b.x, q.x + q.w)), cy = Math.max(q.y, Math.min(b.y, q.y + q.h));
    const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
    if (d < r && d > 0) { const p = (r - d) / d; b.x += dx * p; b.y += dy * p; b.vx *= -0.4; b.vy *= -0.4; hit = true; }
  }
  return hit;
}
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
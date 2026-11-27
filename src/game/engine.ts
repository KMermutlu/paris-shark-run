import { Audio } from "./audio";
import { WORLD, dateSeed, makeCity, rng, spawnBuoy, spawnFlotsam, spawnShark, spawnSignal, spawnSurvivor, spawnZone, type Buoy, type Flotsam, type Landmark, type Shark, type Signal, type Survivor, type Zone } from "./entities";
import { BOATS, collideRects, dist, updateBoat, type Boat, type Input } from "./physics";
import { render, type Fx } from "./renderer";

export type Mode = "arcade" | "daily" | "rampage";
export interface HudState { time: number; score: number; multiplier: number; combo: number; comboProgress: number; speed: number; boost: number; arrowAngle: number; carrying: number; status: string; danger: boolean; }
export interface GameOverStats { score: number; rescued: number; nearMisses: number; maxCombo: number; mode: Mode; }
export interface EngineCallbacks { onHud: (h: HudState) => void; onCallout: (text: string) => void; onNearMiss: () => void; onGameOver: (s: GameOverStats) => void; }

export class Engine {
  private ctx: CanvasRenderingContext2D; private raf = 0; private last = 0; private paused = false; private running = false;
  audio = new Audio(); private touch: Input = { steer: 0, throttle: 0, drift: false, boost: false }; private keys = new Set<string>();
  private boat!: Boat; private city: Landmark[] = []; private buoys: Buoy[] = []; private flotsam: Flotsam[] = []; private signals: Signal[] = []; private fx: Fx[] = [];
  private slowmo = 0; private zoom = 1; private shake = 0; private heart = 0; private pingT = 0; private survivors: Survivor[] = []; private zone: Zone | null = null; private sharks: Shark[] = [];
  private carrying = 0; private time = 60; private score = 0; private combo = 0; private comboTimer = 0; private maxCombo = 0; private rescued = 0; private near = 0; private t = 0; private r = rng(1);
  private spec = BOATS[0]!; private mode: Mode = "arcade"; private status = ""; private hudTick = 0;
  constructor(private canvas: HTMLCanvasElement, private cb: EngineCallbacks) {
    this.ctx = canvas.getContext("2d")!; window.addEventListener("keydown", this.kd); window.addEventListener("keyup", this.ku); window.addEventListener("resize", this.resize); this.resize();
  }
  private kd = (e: KeyboardEvent) => { this.keys.add(e.key.toLowerCase()); if (e.key === " " || e.key.startsWith("Arrow")) e.preventDefault(); };
  private ku = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
  private resize = () => { const d = Math.min(2, window.devicePixelRatio || 1); this.canvas.width = this.canvas.clientWidth * d; this.canvas.height = this.canvas.clientHeight * d; this.ctx.setTransform(d, 0, 0, d, 0, 0); };
  setTouchInput(i: Partial<Input>) { Object.assign(this.touch, i); }
  start(mode: Mode, boatId: string) {
    this.mode = mode; this.spec = BOATS.find((b) => b.id === boatId) ?? BOATS[0]!;
    this.r = rng(mode === "daily" ? dateSeed() : Math.floor(Math.random() * 1e9));
    this.city = makeCity(this.r); this.boat = { x: WORLD / 2, y: WORLD / 2, angle: -Math.PI / 2, vx: 0, vy: 0, boost: 1 };
    this.survivors = Array.from({ length: 8 }, () => spawnSurvivor(this.r, this.city)); this.zone = null;
    this.sharks = [spawnShark(this.r, this.city, mode === "rampage" ? 260 : 200)];
    if (mode === "rampage") for (let i = 0; i < 5; i++) this.sharks.push(spawnShark(this.r, this.city, 390, true));
    this.buoys = Array.from({ length: 10 }, () => spawnBuoy(this.r, this.city));
    this.flotsam = Array.from({ length: 220 }, () => spawnFlotsam(this.r));
    this.signals = Array.from({ length: 14 }, () => spawnSignal(this.r, this.city));
    this.fx = []; this.slowmo = 0; this.zoom = 1; this.shake = 0; this.heart = 0;
    Object.assign(this, { carrying: 0, time: 60, score: 0, combo: 0, comboTimer: 0, maxCombo: 0, rescued: 0, near: 0, t: 0, paused: false, running: true });
    this.say("Sophia: Survivors spotted! Pick them up!"); this.audio.init(); this.audio.startMusic();
    this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop);
  }
  setPaused(p: boolean) { this.paused = p; if (!p) this.last = performance.now(); }
  setMuted(m: boolean) { this.audio.muted = m; }
  snapshot(): string | null { try { return this.canvas.toDataURL("image/png"); } catch { return null; } }
  stop() { this.running = false; cancelAnimationFrame(this.raf); this.audio.stopMusic(); }
  destroy() { this.stop(); window.removeEventListener("keydown", this.kd); window.removeEventListener("keyup", this.ku); window.removeEventListener("resize", this.resize); }
  private say(s: string) { this.status = s; }
  private input(): Input {
    const k = this.keys, kx = (k.has("arrowright") || k.has("d") ? 1 : 0) - (k.has("arrowleft") || k.has("a") ? 1 : 0);
    const ky = (k.has("arrowup") || k.has("w") ? 1 : 0) - (k.has("arrowdown") || k.has("s") ? 0.5 : 0);
    return { steer: kx || this.touch.steer, throttle: ky || this.touch.throttle, drift: k.has(" ") || this.touch.drift, boost: k.has("shift") || this.touch.boost };
  }
  private loop = (now: number) => {
    if (!this.running) return; this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (this.paused) return;
    const real = dt; this.slowmo = Math.max(0, this.slowmo - real);
    this.update(this.slowmo > 0 ? dt * 0.35 : dt);
    this.zoom += ((this.slowmo > 0 ? 1.35 : 1) - this.zoom) * Math.min(1, real * 6); this.shake = Math.max(0, this.shake - real * 2);
    for (const e of this.fx) e.age += real; this.fx = this.fx.filter((e) => e.age < e.life);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    render(this.ctx, w, h, { boat: this.boat, spec: this.spec, city: this.city, survivors: this.survivors, zone: this.zone, carrying: this.carrying, sharks: this.sharks, buoys: this.buoys, flotsam: this.flotsam, signals: this.signals, fx: this.fx, t: this.t, zoom: this.zoom, shake: this.shake, heartbeat: this.heart, sonarRange: 900 * this.spec.sonar });
  };
  private update(dt: number) {
    this.t += dt; this.time -= dt; const b = this.boat;
    updateBoat(b, this.input(), this.spec, dt); b.vx += 18 * dt;
    for (const f of this.flotsam) { f.x += 25 * dt; if (f.x > WORLD) f.x = 0; }
    if (this.spec.id === "hydrofoil" && (this.pingT -= dt) <= 0) { this.pingT = 2.2; this.fx.push({ x: b.x, y: b.y, age: 0, life: 1.6, kind: "ping" }); }
    for (const u of this.buoys) {
      if (!u.armed) { if ((u.cooldown -= dt) <= 0) u.armed = true; continue; }
      if (dist(u, b) < 34) { u.armed = false; u.cooldown = 12; this.time -= 3; this.combo = 0; this.shake = 1; b.vx *= -0.6; b.vy *= -0.6; this.fx.push({ x: u.x, y: u.y, age: 0, life: 1, kind: "boom" }, { x: u.x, y: u.y, age: 0, life: 1.5, kind: "ripple", r: 40 }); this.audio.danger(); this.cb.onCallout("UXO BLAST! -3s"); this.say("Sophia: WWII ordnance! Watch the buoys!"); }
    }
    b.x = Math.max(20, Math.min(WORLD - 20, b.x)); b.y = Math.max(20, Math.min(WORLD - 20, b.y));
    if (collideRects(b, this.city, 24)) this.combo = 0;
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }
    const mult = 1 + Math.min(4, Math.floor(this.combo / 2));
    for (let i = this.survivors.length - 1; i >= 0; i--) {
      if (this.carrying < 3 && dist(this.survivors[i]!, b) < 40) {
        this.survivors.splice(i, 1); this.carrying++; this.audio.pickup(); this.cb.onCallout("PICK UP!");
        if (!this.zone) this.zone = spawnZone(this.r, this.city);
        this.survivors.push(spawnSurvivor(this.r, this.city)); this.say(`Sophia: Get them to ${this.zone.name}!`);
      }
    }
    if (this.zone && this.carrying > 0 && dist(this.zone, b) < 60) {
      this.combo += this.carrying; this.comboTimer = 8; this.maxCombo = Math.max(this.maxCombo, this.combo);
      const m = 1 + Math.min(4, Math.floor(this.combo / 2));
      const pts = this.carrying * 100 * m + Math.round(Math.hypot(b.vx, b.vy)); this.score += pts; this.rescued += this.carrying; this.time += 4 * this.carrying;
      this.cb.onCallout(this.carrying >= 3 ? `FULL BOAT! +${pts}` : m > 1 ? `x${m} COMBO! +${pts}` : `RESCUED! +${pts}`);
      this.carrying = 0; this.zone = null; this.audio.deliver(); this.say("Sophia: Nice! More survivors on sonar.");
    }
    let danger = false, closest = 1e9;
    for (const s of this.sharks) {
      const d = dist(s, b), range = (s.pup ? 450 : 600) * this.spec.sonar; if (!s.pup) closest = Math.min(closest, d);
      s.lunge = Math.max(0, s.lunge - dt * 2); if (d < 260 && !s.pup) s.lunge = 1;
      if (Math.random() < dt * 2) this.fx.push({ x: s.x, y: s.y, age: 0, life: 0.8, kind: "foam", r: s.pup ? 5 : 15 });
      const target = d < range ? Math.atan2(b.y - s.y, b.x - s.x) : s.angle + Math.sin(this.t + s.x) * 0.02;
      let da = target - s.angle; da = Math.atan2(Math.sin(da), Math.cos(da)); s.angle += da * Math.min(1, dt * 2);
      const spd = s.speed * (1 + s.lunge * 0.5); s.x += Math.cos(s.angle) * spd * dt; s.y += Math.sin(s.angle) * spd * dt;
      if (s.x < 50 || s.x > WORLD - 50 || s.y < 50 || s.y > WORLD - 50) s.angle += Math.PI;
      s.nearCooldown -= dt;
      if (d < range * 0.6) danger = true;
      if (d < (s.pup ? 28 : 45)) { this.fx.push({ x: b.x, y: b.y, age: 0, life: 2.5, kind: "blood" }, { x: b.x, y: b.y, age: 0, life: 1.2, kind: "ripple", r: 30 }); this.shake = 1;
        if (s.pup) { this.time -= 2; this.combo = 0; s.angle += Math.PI; s.nearCooldown = 2; this.audio.danger(); this.cb.onCallout("PUP BITE! -2s"); this.say("Sophia: Her offspring! They're everywhere!"); continue; }
        this.time -= 5; this.combo = 0; this.carrying = 0; this.zone = null; s.angle += Math.PI; s.x -= Math.cos(s.angle) * -200; s.nearCooldown = 3; this.audio.danger(); this.cb.onCallout("LILITH BITE! -5s"); this.say("Sophia: She hit us! We lost the survivors!"); }
      else if (d < 110 && s.nearCooldown <= 0 && !s.pup) { this.slowmo = 0.9; this.heart = 1; this.fx.push({ x: s.x, y: s.y, age: 0, life: 1.4, kind: "ripple", r: 20 }, { x: b.x, y: b.y, age: 0, life: 1, kind: "foam", r: 30 }); s.nearCooldown = 3; this.near++; this.score += 250; this.cb.onNearMiss(); this.cb.onCallout("NEAR MISS! +250"); this.say("Sophia: LILITH! That was too close!"); }
    }
    this.heart = Math.max(this.heart - dt * 0.6, closest < 350 ? 1 - closest / 350 : 0);
    if (danger && !this.status.includes("LILITH")) this.say("Sophia: Sonar ping — Lilith is circling!");
    const target = this.zone && this.carrying ? this.zone : this.survivors.reduce((a, v) => (dist(v, b) < dist(a, b) ? v : a), this.survivors[0]!);
    if (this.time <= 0) { this.time = 0; this.stop(); this.cb.onGameOver({ score: this.score, rescued: this.rescued, nearMisses: this.near, maxCombo: this.maxCombo, mode: this.mode }); }
    if ((this.hudTick += dt) > 0.05 || this.time === 0) {
      this.hudTick = 0;
      this.cb.onHud({ time: this.time, score: this.score, multiplier: mult, combo: this.combo, comboProgress: Math.max(0, this.comboTimer / 8), speed: Math.hypot(b.vx, b.vy) / (this.spec.maxSpeed * 1.5), boost: b.boost, arrowAngle: Math.atan2(target.y - b.y, target.x - b.x), carrying: this.carrying, status: this.status, danger });
    }
  }
}

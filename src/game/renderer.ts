import { WORLD, type Buoy, type Flotsam, type Landmark, type Shark, type Signal, type Survivor, type Zone } from "./entities";
import type { Boat, BoatSpec } from "./physics";
export interface Fx { x: number; y: number; age: number; life: number; kind: "ripple" | "blood" | "boom" | "ping" | "foam"; r?: number; }
export interface RenderState {
  boat: Boat; spec: BoatSpec; city: Landmark[]; survivors: Survivor[]; zone: Zone | null; carrying: number; sharks: Shark[];
  buoys: Buoy[]; flotsam: Flotsam[]; signals: Signal[]; fx: Fx[]; t: number; zoom: number; shake: number; heartbeat: number; sonarRange: number;
}
type C = CanvasRenderingContext2D;
const INK = "#000";
function glow(ctx: C, x: number, y: number, r: number, color: string, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
}

export function render(ctx: C, w: number, h: number, s: RenderState) {
  const b = s.boat, z = s.zoom, t = s.t;
  const vw = w / z, vh = h / z, cx = b.x - vw / 2, cy = b.y - vh / 2;
  // murky slate-green Seine
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0d2622"); g.addColorStop(1, "#06120f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.save();
  const sh = s.shake * 10; ctx.translate(w / 2 + (Math.random() - 0.5) * sh, h / 2 + (Math.random() - 0.5) * sh); ctx.scale(z, z); ctx.translate(-b.x, -b.y);
  const vis = (x: number, y: number, m = 300) => x > cx - m && x < cx + vw + m && y > cy - m && y < cy + vh + m;

  // flowing river currents (drift east)
  ctx.strokeStyle = "rgba(120,200,170,0.10)"; ctx.lineWidth = 2;
  for (let y = Math.floor(cy / 50) * 50; y < cy + vh + 50; y += 50) {
    ctx.beginPath(); const off = (t * 40 + y * 3) % 120;
    for (let x = Math.floor(cx / 120) * 120 - 120 + off; x < cx + vw + 120; x += 120) { ctx.moveTo(x, y + Math.sin(x / 70 + y) * 4); ctx.lineTo(x + 50, y + Math.sin((x + 50) / 70 + y) * 4); }
    ctx.stroke();
  }
  ctx.strokeStyle = "#ff2d4a"; ctx.lineWidth = 8; ctx.setLineDash([30, 20]); ctx.strokeRect(0, 0, WORLD, WORLD); ctx.setLineDash([]);

  // flotsam garbage patches
  for (const f of s.flotsam) if (vis(f.x, f.y, 40)) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a + t * 0.2);
    ctx.fillStyle = ["#3b3a2a", "#5c4a32", "#2f4a44", "#6a6458"][f.kind]!; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    if (f.kind === 0) { ctx.fillRect(-f.s, -f.s / 3, f.s * 2, f.s / 1.5); ctx.strokeRect(-f.s, -f.s / 3, f.s * 2, f.s / 1.5); }
    else if (f.kind === 1) { ctx.beginPath(); ctx.arc(0, 0, f.s / 2, 0, 7); ctx.fill(); ctx.stroke(); }
    else if (f.kind === 2) { ctx.beginPath(); ctx.moveTo(-f.s, 0); ctx.lineTo(0, -f.s / 2); ctx.lineTo(f.s, f.s / 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(-f.s / 2, -f.s / 2, f.s, f.s); ctx.strokeRect(-f.s / 2, -f.s / 2, f.s, f.s); }
    ctx.restore();
  }

  // blood plumes & ripples (on water)
  for (const e of s.fx) {
    const k = e.age / e.life;
    if (e.kind === "blood") { const r = 30 + k * 160; const gg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r); gg.addColorStop(0, `rgba(150,0,10,${0.75 * (1 - k)})`); gg.addColorStop(0.6, `rgba(110,0,10,${0.45 * (1 - k)})`); gg.addColorStop(1, "rgba(80,0,0,0)"); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 7); ctx.fill(); }
    else if (e.kind === "ripple" || e.kind === "foam") { ctx.strokeStyle = e.kind === "foam" ? `rgba(230,255,250,${0.6 * (1 - k)})` : `rgba(190,255,235,${0.5 * (1 - k)})`; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const rr = (e.r ?? 20) + k * 140 - i * 25; if (rr <= 0) continue; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, 7); ctx.stroke(); } }
    else if (e.kind === "ping") { ctx.strokeStyle = `rgba(0,230,255,${0.7 * (1 - k)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, k * s.sonarRange, 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, k * s.sonarRange * 0.8, 0, 7); ctx.stroke(); }
  }

  // sharks beneath the surface
  for (const sk of s.sharks) if (vis(sk.x, sk.y, 200)) drawShark(ctx, sk, t);

  // buoys (WWII ordnance)
  for (const u of s.buoys) if (vis(u.x, u.y)) drawBuoy(ctx, u, t);
  // traffic signals
  for (const sg of s.signals) if (vis(sg.x, sg.y)) { const on = Math.sin(t * 5 + sg.phase) > 0; ctx.fillStyle = "#1b1b1b"; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(sg.x - 7, sg.y - 18, 14, 36); ctx.strokeRect(sg.x - 7, sg.y - 18, 14, 36); ctx.fillStyle = on ? "#ffb000" : "#4a3300"; ctx.beginPath(); ctx.arc(sg.x, sg.y, 5, 0, 7); ctx.fill(); if (on) glow(ctx, sg.x, sg.y, 60, "rgba(255,170,0,0.5)"); }

  // landmarks
  for (const q of s.city) if (vis(q.x + q.w / 2, q.y + q.h / 2, 400)) drawLandmark(ctx, q, t);

  // survivors on cars/chimneys/debris with flares
  for (const v of s.survivors) if (vis(v.x, v.y)) drawSurvivor(ctx, v, t);

  if (s.zone) { const p = 55 + Math.sin(t * 4) * 8; glow(ctx, s.zone.x, s.zone.y, 140, "rgba(57,255,136,0.35)"); ctx.strokeStyle = "#39ff88"; ctx.lineWidth = 6; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.arc(s.zone.x, s.zone.y, p, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = "#39ff88"; ctx.font = "bold 18px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText(s.zone.name.toUpperCase(), s.zone.x, s.zone.y - p - 10); }

  drawBoat(ctx, b, s.spec, t);

  // explosions on top
  for (const e of s.fx) if (e.kind === "boom") { const k = e.age / e.life; glow(ctx, e.x, e.y, 60 + k * 220, `rgba(255,${180 - k * 150},40,${1 - k})`); ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(e.x, e.y, 30 + k * 260, 0, 7); ctx.stroke(); }

  // searchlights: Eiffel + random roofs sweep
  ctx.globalCompositeOperation = "lighter";
  for (const q of s.city) if ((q.kind === "eiffel" || (q.kind === "roof" && q.seed < 0.15)) && vis(q.x, q.y, 900)) {
    const ox = q.x + q.w / 2, oy = q.y + q.h / 2, a = t * (q.kind === "eiffel" ? 0.6 : 0.4) + q.seed * 10, L = q.kind === "eiffel" ? 900 : 600;
    for (const dir of q.kind === "eiffel" ? [0, Math.PI] : [0]) {
      const aa = a + dir, gg = ctx.createRadialGradient(ox, oy, 10, ox, oy, L); gg.addColorStop(0, "rgba(255,250,210,0.35)"); gg.addColorStop(1, "rgba(255,250,210,0)");
      ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, L, aa - 0.12, aa + 0.12); ctx.closePath(); ctx.fill();
    }
  }
  // flares & sirens glow
  for (const v of s.survivors) if (vis(v.x, v.y)) glow(ctx, v.x + 14, v.y - 26, 90 + Math.random() * 20, "rgba(255,70,30,0.45)");
  for (const q of s.city) if (q.kind === "bridge" && vis(q.x, q.y, 300)) { const p = Math.sin(t * 6 + q.seed * 9) > 0; glow(ctx, q.x + 10, q.y, 120, p ? "rgba(255,0,30,0.5)" : "rgba(255,0,30,0.15)"); }
  if (s.spec.id === "police") { const p = Math.floor(t * 8) % 2 === 0; glow(ctx, b.x + Math.cos(b.angle + 1.5) * 40, b.y + Math.sin(b.angle + 1.5) * 40, 150, p ? "rgba(30,80,255,0.55)" : "rgba(255,20,40,0.5)"); glow(ctx, b.x - Math.cos(b.angle + 1.5) * 40, b.y - Math.sin(b.angle + 1.5) * 40, 120, p ? "rgba(255,20,40,0.4)" : "rgba(30,80,255,0.45)"); }
  glow(ctx, b.x + Math.cos(b.angle) * 120, b.y + Math.sin(b.angle) * 120, 180, "rgba(220,240,255,0.15)");
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();

  // night darkness vignette
  const dv = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
  dv.addColorStop(0, "rgba(0,0,0,0)"); dv.addColorStop(1, "rgba(0,5,8,0.8)"); ctx.fillStyle = dv; ctx.fillRect(0, 0, w, h);

  // hydrofoil sonar edge blips
  if (s.spec.id === "hydrofoil") {
    const blip = (x: number, y: number, col: string) => {
      const sx = (x - b.x) * z + w / 2, sy = (y - b.y) * z + h / 2; if (sx > 0 && sx < w && sy > 0 && sy < h) return;
      const d = Math.hypot(x - b.x, y - b.y); if (d > s.sonarRange) return;
      const a = Math.atan2(y - b.y, x - b.x), m = 26, ex = Math.max(m, Math.min(w - m, w / 2 + Math.cos(a) * w)), ey = Math.max(m, Math.min(h - m, h / 2 + Math.sin(a) * h));
      ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey, 9 + Math.sin(t * 8) * 2, 0, 7); ctx.fill(); ctx.stroke();
    };
    s.sharks.forEach((k) => blip(k.x, k.y, "#ff2d4a")); s.survivors.forEach((v) => blip(v.x, v.y, "#ffe600"));
  }

  // heartbeat vignette
  if (s.heartbeat > 0.01) {
    const beat = Math.pow(Math.abs(Math.sin(t * 7)), 6), a = s.heartbeat * (0.45 + beat * 0.55);
    const hv = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.65);
    hv.addColorStop(0, "rgba(255,0,20,0)"); hv.addColorStop(1, `rgba(200,0,20,${a})`); ctx.fillStyle = hv; ctx.fillRect(0, 0, w, h);
  }
}

function drawShark(ctx: C, sk: Shark, t: number) {
  const sc = sk.pup ? 0.45 : 1 + sk.lunge * 0.15;
  // wake + foam behind fin
  ctx.save(); ctx.translate(sk.x, sk.y); ctx.rotate(sk.angle);
  ctx.strokeStyle = "rgba(220,255,250,0.5)"; ctx.lineWidth = 3 * sc;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(10 * sc, 0); ctx.quadraticCurveTo(-60 * sc, side * 30 * sc, -160 * sc, side * (55 + Math.sin(t * 6) * 6) * sc); ctx.stroke(); }
  ctx.scale(sc, sc);
  // submerged body (dark slate, scarred white belly)
  ctx.globalAlpha = 0.75; ctx.fillStyle = "#1c2a31";
  ctx.beginPath(); ctx.moveTo(95, 0); ctx.quadraticCurveTo(60, -30, -10, -28); ctx.quadraticCurveTo(-70, -18, -100, 0); ctx.quadraticCurveTo(-70, 18, -10, 28); ctx.quadraticCurveTo(60, 30, 95, 0); ctx.fill();
  ctx.fillStyle = "#b9c4c4"; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(10, 0, 55, 10, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.75; ctx.fillStyle = "#1c2a31";
  const tw = Math.sin(t * 10 + sk.x) * 10; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(-135, -36 + tw); ctx.lineTo(-120, 0); ctx.lineTo(-135, 30 + tw); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, -24); ctx.lineTo(-20, -60); ctx.lineTo(-10, -22); ctx.fill(); ctx.beginPath(); ctx.moveTo(20, 24); ctx.lineTo(-20, 60); ctx.lineTo(-10, 22); ctx.fill();
  ctx.globalAlpha = 1;
  // scars
  ctx.strokeStyle = "rgba(220,220,210,0.5)"; ctx.lineWidth = 2; for (const [a, b2] of [[30, -14], [-20, 10], [5, -20]]) { ctx.beginPath(); ctx.moveTo(a!, b2!); ctx.lineTo(a! - 18, b2! + 6); ctx.stroke(); }
  // glowing eyes
  ctx.fillStyle = sk.pup ? "#ffb000" : "#ffe600"; for (const ey of [-12, 12]) { ctx.beginPath(); ctx.arc(70, ey, 4, 0, 7); ctx.fill(); }
  ctx.globalCompositeOperation = "lighter"; glow(ctx, 70, -12, 18, "rgba(255,220,0,0.6)"); glow(ctx, 70, 12, 18, "rgba(255,220,0,0.6)"); ctx.globalCompositeOperation = "source-over";
  // breaching dorsal fin (above water, crisp)
  ctx.fillStyle = "#2c3b43"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-25, -12); ctx.lineTo(-45, -4); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8f0f0"; ctx.beginPath(); ctx.moveTo(-25, -12); ctx.lineTo(-45, -4); ctx.lineTo(-36, -5); ctx.fill();
  ctx.fillStyle = "rgba(240,255,255,0.8)"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(34 + Math.random() * 6, (Math.random() - 0.5) * 18, 3 + Math.random() * 3, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawBuoy(ctx: C, u: Buoy, t: number) {
  const on = u.armed && Math.sin(t * 6 + u.phase) > 0.2, bob = Math.sin(t * 2 + u.phase) * 2;
  if (on) { ctx.globalCompositeOperation = "lighter"; glow(ctx, u.x, u.y, 110, "rgba(255,40,0,0.55)"); ctx.globalCompositeOperation = "source-over"; }
  ctx.strokeStyle = "rgba(255,60,0,0.4)"; ctx.setLineDash([6, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(u.x, u.y, 60, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.translate(u.x, u.y + bob);
  ctx.fillStyle = u.armed ? "#3d4a2a" : "#222"; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.stroke(); }
  ctx.fillStyle = "#ffe600"; ctx.fillRect(-12, -4, 24, 8); ctx.fillStyle = INK; for (let i = -12; i < 12; i += 6) ctx.fillRect(i, -4, 3, 8);
  ctx.fillStyle = on ? "#ff2d00" : "#550"; ctx.beginPath(); ctx.arc(0, -10, 4, 0, 7); ctx.fill();
  if (u.armed) { ctx.fillStyle = "#ffe600"; ctx.font = "bold 11px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText("⚠ DANGER UXO", 0, -34); }
  ctx.restore();
}

function drawLandmark(ctx: C, q: Landmark, t: number) {
  const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  switch (q.kind) {
    case "eiffel": {
      // four flooded legs + iron lattice
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(q.x - 10, q.y - 10, q.w + 20, q.h + 20);
      ctx.strokeStyle = "#7a4a2a"; ctx.lineWidth = 3;
      for (let i = 0; i <= 10; i++) { const k = i / 10; ctx.beginPath(); ctx.moveTo(q.x + q.w * k, q.y); ctx.lineTo(cx, cy); ctx.moveTo(q.x + q.w * k, q.y + q.h); ctx.lineTo(cx, cy); ctx.moveTo(q.x, q.y + q.h * k); ctx.lineTo(cx, cy); ctx.moveTo(q.x + q.w, q.y + q.h * k); ctx.lineTo(cx, cy); ctx.stroke(); }
      ctx.strokeStyle = "#a8643a"; ctx.lineWidth = 2; for (const r of [30, 55, 78]) { ctx.strokeRect(cx - r, cy - r, r * 2, r * 2); }
      for (const [lx, ly] of [[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]]) { ctx.fillStyle = "#4a2c18"; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(lx!, ly!, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "rgba(200,255,240,0.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx!, ly!, 28 + Math.sin(t * 2) * 3, 0, 7); ctx.stroke(); }
      ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffe600"; ctx.font = "bold 16px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText("TOUR EIFFEL", cx, q.y - 30); break;
    }
    case "louvre": {
      ctx.globalCompositeOperation = "lighter"; glow(ctx, cx, cy, q.w * 1.1, `rgba(0,230,220,${0.35 + Math.sin(t * 1.5) * 0.1})`); ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(0,180,190,0.35)"; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + q.w, q.y); ctx.lineTo(q.x + q.w, q.y + q.h); ctx.lineTo(q.x, q.y + q.h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(180,255,250,0.8)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + q.w, q.y + q.h); ctx.moveTo(q.x + q.w, q.y); ctx.lineTo(q.x, q.y + q.h); ctx.stroke();
      ctx.lineWidth = 1; for (let i = 1; i < 6; i++) { const k = (i / 6) * q.w / 2; ctx.strokeRect(cx - k, cy - k, k * 2, k * 2); }
      ctx.fillStyle = "#e0fffc"; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#00e0ff"; ctx.font = "bold 14px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText("LOUVRE", cx, q.y - 12); break;
    }
    case "notredame": {
      ctx.fillStyle = "#2a2a30"; ctx.fillRect(q.x + 50, q.y + 20, q.w - 60, q.h - 40); ctx.strokeRect(q.x + 50, q.y + 20, q.w - 60, q.h - 40);
      ctx.strokeStyle = "#555"; ctx.lineWidth = 2; for (let x = q.x + 60; x < q.x + q.w - 10; x += 18) { ctx.beginPath(); ctx.moveTo(x, q.y + 20); ctx.lineTo(x + 9, q.y + 8); ctx.lineTo(x + 18, q.y + 20); ctx.stroke(); }
      for (const ty of [q.y, q.y + q.h - 50]) { ctx.fillStyle = "#3a3a42"; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(q.x, ty, 60, 50); ctx.strokeRect(q.x, ty, 60, 50); ctx.fillStyle = "#1a1a20"; for (let i = 0; i < 3; i++) ctx.fillRect(q.x + 8 + i * 18, ty + 10, 8, 26); }
      // rose window
      ctx.save(); ctx.translate(q.x + 30, cy); ctx.globalCompositeOperation = "lighter"; glow(ctx, 0, 0, 50, "rgba(255,120,60,0.45)"); ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#4a1030"; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#ffb060"; ctx.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.stroke(); ctx.restore();
      ctx.fillStyle = "#ffe600"; ctx.font = "bold 14px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText("NOTRE-DAME", cx, q.y - 10); break;
    }
    case "bridge": {
      ctx.fillStyle = "#6e6555"; ctx.fillRect(q.x, q.y, q.w, q.h); ctx.strokeRect(q.x, q.y, q.w, q.h);
      ctx.fillStyle = "#06120f"; ctx.beginPath(); ctx.moveTo(q.x + q.w * 0.55, q.y - 2); ctx.lineTo(q.x + q.w * 0.62, q.y + q.h * 0.5); ctx.lineTo(q.x + q.w * 0.58, q.y + q.h + 2); ctx.lineTo(q.x + q.w * 0.75, q.y + q.h + 2); ctx.lineTo(q.x + q.w * 0.7, q.y - 2); ctx.fill();
      ctx.strokeStyle = "#3a352c"; ctx.lineWidth = 2; for (let x = q.x + 10; x < q.x + q.w; x += 20) { ctx.beginPath(); ctx.moveTo(x, q.y); ctx.lineTo(x, q.y + 6); ctx.moveTo(x, q.y + q.h); ctx.lineTo(x, q.y + q.h - 6); ctx.stroke(); }
      for (let x = q.x + 25; x < q.x + q.w; x += 70) for (const y of [q.y + 4, q.y + q.h - 4]) { ctx.fillStyle = "#1d2a1d"; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalCompositeOperation = "lighter"; glow(ctx, x, y, 40, "rgba(255,210,120,0.5)"); ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#ffe8a0"; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#ffd36a"; ctx.font = "bold 12px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText(q.seed > 0.5 ? "PONT ALEXANDRE III" : "PONT NEUF", q.x + q.w * 0.3, q.y - 8); break;
    }
    case "metro": {
      ctx.strokeStyle = "#1f4f3a"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(q.x, q.y + q.h); ctx.quadraticCurveTo(q.x - 6, q.y, q.x + q.w / 2, q.y + 4); ctx.quadraticCurveTo(q.x + q.w + 6, q.y, q.x + q.w, q.y + q.h); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#e8d48a"; ctx.fillRect(q.x + 6, q.y + 8, q.w - 12, 12); ctx.strokeRect(q.x + 6, q.y + 8, q.w - 12, 12);
      ctx.fillStyle = "#1f4f3a"; ctx.font = "bold 8px serif"; ctx.textAlign = "center"; ctx.fillText("METROPOLITAIN", q.x + q.w / 2, q.y + 17);
      for (const lx of [q.x, q.x + q.w]) { ctx.globalCompositeOperation = "lighter"; glow(ctx, lx, q.y + 2, 24, "rgba(255,120,40,0.6)"); ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#ff7a2a"; ctx.beginPath(); ctx.arc(lx, q.y + 2, 5, 0, 7); ctx.fill(); ctx.stroke(); }
      break;
    }
    case "kiosk": {
      ctx.fillStyle = "#1f5a3a"; ctx.beginPath(); ctx.arc(cx, cy, q.w / 2, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d8c27a"; ctx.beginPath(); ctx.arc(cx, cy, q.w / 2 - 7, 0, 7); ctx.fill();
      ctx.fillStyle = "#c22"; ctx.fillRect(cx - 10, cy - 6, 20, 12); ctx.fillStyle = "#1f5a3a"; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill(); ctx.stroke(); break;
    }
    default: {
      // zinc mansard rooftops with chimneys
      ctx.fillStyle = "#3d4a52"; ctx.fillRect(q.x, q.y, q.w, q.h); ctx.strokeRect(q.x, q.y, q.w, q.h);
      ctx.strokeStyle = "#56656e"; ctx.lineWidth = 2; for (let x = q.x + 12; x < q.x + q.w; x += 12) { ctx.beginPath(); ctx.moveTo(x, q.y + 4); ctx.lineTo(x, q.y + q.h - 4); ctx.stroke(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(q.x + 14, q.y + 14, q.w - 28, q.h - 28);
      const n = 2 + Math.floor(q.seed * 4); for (let i = 0; i < n; i++) { const x = q.x + 20 + ((q.seed * 997 * (i + 1)) % (q.w - 50)), y = q.y + 20 + ((q.seed * 613 * (i + 3)) % (q.h - 50)); ctx.fillStyle = "#8a4a32"; ctx.fillRect(x, y, 22, 14); ctx.strokeRect(x, y, 22, 14); ctx.fillStyle = "#2a1a12"; for (let k = 0; k < 3; k++) ctx.fillRect(x + 3 + k * 7, y + 3, 4, 4); }
      ctx.fillStyle = "rgba(255,200,80,0.55)"; for (let i = 0; i < 3; i++) { const x = q.x + 30 + ((q.seed * 331 * (i + 1)) % (q.w - 60)); ctx.fillRect(x, q.y + q.h - 22, 10, 8); }
      if (q.seed > 0.85) { ctx.fillStyle = Math.sin(t * 8) > 0 ? "#ff2d4a" : "#1e6bff"; ctx.beginPath(); ctx.arc(q.x + q.w - 20, q.y + 20, 7, 0, 7); ctx.fill(); ctx.stroke(); }
    }
  }
}

function drawSurvivor(ctx: C, v: Survivor, t: number) {
  const bob = Math.sin(t * 3 + v.bob) * 2; ctx.save(); ctx.translate(v.x, v.y + bob); ctx.strokeStyle = INK; ctx.lineWidth = 3;
  if (v.perch === "car") { ctx.fillStyle = "#5a1a1a"; ctx.beginPath(); ctx.roundRect(-26, -14, 52, 28, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#9cc"; ctx.fillRect(-14, -10, 28, 20); }
  else if (v.perch === "chimney") { ctx.fillStyle = "#6f7c84"; ctx.fillRect(-24, -12, 48, 24); ctx.strokeRect(-24, -12, 48, 24); ctx.fillStyle = "#8a4a32"; ctx.fillRect(-8, -8, 16, 16); ctx.strokeRect(-8, -8, 16, 16); }
  else { ctx.fillStyle = "#5c4a32"; ctx.beginPath(); ctx.moveTo(-28, -6); ctx.lineTo(24, -14); ctx.lineTo(28, 8); ctx.lineTo(-22, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // triathlete in high-vis wetsuit + swim cap
  ctx.fillStyle = "#ccff00"; ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ff6a00"; ctx.beginPath(); ctx.arc(0, -10, 7, 0, 7); ctx.fill(); ctx.stroke();
  // waving arm + flare
  const wave = Math.sin(t * 8 + v.bob) * 0.5; ctx.save(); ctx.translate(5, -4); ctx.rotate(-0.8 + wave); ctx.strokeStyle = "#ccff00"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.stroke();
  ctx.fillStyle = "#ff2d00"; ctx.fillRect(-2, -26, 4, 9); ctx.fillStyle = "#fff6c0"; ctx.beginPath(); ctx.arc(0, -28, 3 + Math.random() * 2, 0, 7); ctx.fill(); ctx.restore();
  ctx.restore();
}

function drawBoat(ctx: C, b: Boat, spec: BoatSpec, t: number) {
  const sp = Math.hypot(b.vx, b.vy); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
  const wl = 30 + sp * 0.18; ctx.fillStyle = "rgba(230,255,250,0.35)";
  const wakes = spec.id === "zodiac" ? [-8, 8] : [0];
  for (const o of wakes) { ctx.beginPath(); ctx.moveTo(-24, o - 6); ctx.lineTo(-24 - wl, o - 14 - wl * 0.25); ctx.lineTo(-24 - wl, o + 14 + wl * 0.25); ctx.lineTo(-24, o + 6); ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  if (spec.id === "hydrofoil") { ctx.strokeStyle = "#9ab"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(16, -22); ctx.lineTo(16, 22); ctx.moveTo(-18, -22); ctx.lineTo(-18, 22); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 4; }
  ctx.fillStyle = spec.color; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(10, -16); ctx.lineTo(-26, -14); ctx.lineTo(-26, 14); ctx.lineTo(10, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (spec.id === "zodiac") { ctx.save(); ctx.clip(); ctx.fillStyle = INK; for (let x = -40; x < 40; x += 12) { ctx.beginPath(); ctx.moveTo(x, -20); ctx.lineTo(x + 6, -20); ctx.lineTo(x - 4, 20); ctx.lineTo(x - 10, 20); ctx.fill(); } ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = "#222"; ctx.fillRect(-32, -12, 8, 8); ctx.fillRect(-32, 4, 8, 8); ctx.fillStyle = "#fff"; ctx.font = "bold 9px 'Russo One'"; ctx.textAlign = "center"; ctx.fillText("SOS", 4, 3); }
  else { ctx.fillStyle = "#fff"; ctx.fillRect(-10, -7, 16, 14); ctx.strokeRect(-10, -7, 16, 14); }
  if (spec.id === "police") { const p = Math.floor(t * 8) % 2 === 0; ctx.fillStyle = p ? "#1e6bff" : "#ff1e3c"; ctx.fillRect(-6, -9, 8, 5); ctx.fillStyle = p ? "#ff1e3c" : "#1e6bff"; ctx.fillRect(-6, 4, 8, 5); ctx.fillStyle = "#fff"; ctx.fillRect(-24, -3, 10, 6); }
  if (spec.id === "hydrofoil") { ctx.save(); ctx.translate(-2, 0); ctx.rotate(t * 4); ctx.strokeStyle = "#00e0ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}

import type { Rect } from "./physics";
export const WORLD = 3200;
export type LandmarkKind = "eiffel" | "louvre" | "bridge" | "notredame" | "roof" | "metro" | "kiosk";
export interface Landmark extends Rect { kind: LandmarkKind; seed: number; }
export type Perch = "car" | "chimney" | "debris";
export interface Survivor { x: number; y: number; bob: number; perch: Perch; }
export interface Zone { x: number; y: number; name: string; }
export interface Shark { x: number; y: number; angle: number; speed: number; nearCooldown: number; pup: boolean; lunge: number; }
export interface Buoy { x: number; y: number; phase: number; armed: boolean; cooldown: number; }
export interface Flotsam { x: number; y: number; a: number; s: number; kind: number; }
export interface Signal { x: number; y: number; phase: number; }
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function dateSeed(d = new Date()) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
const FIXED: Record<string, LandmarkKind> = { "1,1": "eiffel", "6,1": "louvre", "6,6": "notredame", "1,6": "louvre" };
export function makeCity(r: () => number): Landmark[] {
  const out: Landmark[] = [];
  for (let gx = 0; gx < 8; gx++) for (let gy = 0; gy < 8; gy++) {
    if ((gx === 3 || gx === 4) && (gy === 3 || gy === 4)) continue;
    const fixed = FIXED[`${gx},${gy}`], ox = gx * 400, oy = gy * 400;
    if (fixed === "eiffel") { out.push({ kind: "eiffel", x: ox + 120, y: oy + 120, w: 160, h: 160, seed: r() }); continue; }
    if (fixed === "louvre") { out.push({ kind: "louvre", x: ox + 110, y: oy + 110, w: 180, h: 180, seed: r() }); continue; }
    if (fixed === "notredame") { out.push({ kind: "notredame", x: ox + 90, y: oy + 130, w: 220, h: 140, seed: r() }); continue; }
    if ((gy === 2 || gy === 5) && (gx === 2 || gx === 5)) { out.push({ kind: "bridge", x: ox + 20, y: oy + 180, w: 260, h: 44, seed: r() }); continue; }
    const p = r();
    if (p < 0.25) continue;
    if (p < 0.33) { out.push({ kind: "metro", x: ox + 160 + r() * 60, y: oy + 160 + r() * 60, w: 70, h: 34, seed: r() }); continue; }
    if (p < 0.41) { out.push({ kind: "kiosk", x: ox + 170 + r() * 60, y: oy + 170 + r() * 60, w: 44, h: 44, seed: r() }); continue; }
    out.push({ kind: "roof", x: ox + 90 + r() * 30, y: oy + 90 + r() * 30, w: 160 + r() * 80, h: 160 + r() * 80, seed: r() });
  }
  return out;
}
const ZONES = ["Notre-Dame Parvis", "Sacré-Cœur Steps", "Arc de Triomphe", "Pont Neuf", "Tour Eiffel Deck", "Louvre Courtyard", "Brigade Fluviale HQ"];
function freeSpot(r: () => number, city: Rect[], pad = 40) {
  for (let i = 0; i < 60; i++) {
    const x = 100 + r() * (WORLD - 200), y = 100 + r() * (WORLD - 200);
    if (!city.some((q) => x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad && y < q.y + q.h + pad)) return { x, y };
  }
  return { x: WORLD / 2, y: WORLD / 2 };
}
const PERCHES: Perch[] = ["car", "chimney", "debris"];
export const spawnSurvivor = (r: () => number, c: Rect[]): Survivor => ({ ...freeSpot(r, c), bob: r() * 6, perch: PERCHES[Math.floor(r() * 3)] ?? "car" });
export const spawnZone = (r: () => number, c: Rect[]): Zone => ({ ...freeSpot(r, c), name: ZONES[Math.floor(r() * ZONES.length)] ?? "Safe Zone" });
export const spawnShark = (r: () => number, c: Rect[], speed: number, pup = false): Shark => ({ ...freeSpot(r, c), angle: r() * 6.28, speed, nearCooldown: 0, pup, lunge: 0 });
export const spawnBuoy = (r: () => number, c: Rect[]): Buoy => ({ ...freeSpot(r, c, 60), phase: r() * 6, armed: true, cooldown: 0 });
export const spawnFlotsam = (r: () => number): Flotsam => ({ x: r() * WORLD, y: r() * WORLD, a: r() * 6.28, s: 6 + r() * 14, kind: Math.floor(r() * 4) });
export const spawnSignal = (r: () => number, c: Rect[]): Signal => ({ ...freeSpot(r, c, 30), phase: r() * 6 });
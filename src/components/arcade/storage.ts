export interface LbEntry { name: string; score: number; rescued: number; }
const LB = "up2-leaderboard", NM = "up2-nearmisses";
export const RAMPAGE_UNLOCK = 5;
export function getLeaderboard(): LbEntry[] { try { return JSON.parse(localStorage.getItem(LB) ?? "[]"); } catch { return []; } }
export function addScore(e: LbEntry) { const l = [...getLeaderboard(), e].sort((a, b) => b.score - a.score).slice(0, 5); localStorage.setItem(LB, JSON.stringify(l)); return l; }
export function getNearMisses() { return Number(localStorage.getItem(NM) ?? 0) || 0; }
export function addNearMiss() { const n = getNearMisses() + 1; localStorage.setItem(NM, String(n)); return n; }
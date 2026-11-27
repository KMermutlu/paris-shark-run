import type { GameOverStats } from "./engine";
export function rankFor(score: number) {
  if (score >= 5000) return { rank: "S", title: "SAVIOR OF PARIS" };
  if (score >= 3000) return { rank: "A", title: "SEINE STORMER" };
  if (score >= 1500) return { rank: "B", title: "CATACOMB RUNNER" };
  if (score >= 600) return { rank: "C", title: "DECK HAND" };
  return { rank: "D", title: "SHARK BAIT" };
}
export function emojiCard(s: GameOverStats, url: string) {
  const r = rankFor(s.score);
  return `🦈 UNDER PARIS 2 — ARCADE RESCUE 🚤\n${r.rank}-RANK: ${r.title}\n🏆 ${s.score} pts\n🛟 ${"🟦".repeat(Math.min(10, s.rescued))}${"⬛".repeat(Math.max(0, 10 - s.rescued))} ${s.rescued} rescued\n⚠️ ${s.nearMisses} Lilith near-misses · 🔥 x${s.maxCombo} combo\nBeat me: ${url}`;
}
export async function makeStoryCard(s: GameOverStats, snapshot: string | null, name: string): Promise<string> {
  await document.fonts?.ready;
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, "#021a26"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  if (snapshot) { const img = new Image(); img.src = snapshot; await new Promise((r) => { img.onload = r; img.onerror = r; }); x.save(); x.beginPath(); x.rect(80, 380, 920, 820); x.clip(); const sc = Math.max(920 / img.width, 820 / img.height); x.drawImage(img, 540 - (img.width * sc) / 2, 790 - (img.height * sc) / 2, img.width * sc, img.height * sc); x.restore(); }
  x.lineWidth = 14; x.strokeStyle = "#000"; x.strokeRect(80, 380, 920, 820); x.strokeStyle = "#00e0ff"; x.lineWidth = 6; x.strokeRect(92, 392, 896, 796);
  x.textAlign = "center"; x.fillStyle = "#ff2d4a"; x.font = "44px Bangers"; x.fillText("NETFLIX PRESENTS", 540, 110);
  x.shadowColor = "rgba(255,30,50,0.8)"; x.shadowBlur = 40; x.fillStyle = "#f2f2f2"; x.font = "italic 110px 'Russo One'"; x.fillText("UNDER PARIS 2", 540, 220); x.shadowBlur = 0;
  x.fillStyle = "#00e0ff"; x.font = "38px 'Russo One'"; x.fillText("— P A R I S   I S   D R O W N E D —", 540, 285);
  x.fillStyle = "#ffe600"; x.font = "60px Bangers"; x.fillText("ARCADE RESCUE", 540, 350);
  const r = rankFor(s.score);
  x.save(); x.translate(820, 1180); x.rotate(-0.2); splat(x, 0, 0, 260); x.fillStyle = "rgba(60,0,0,0.35)"; x.fillRect(-200, -110, 400, 220); x.strokeStyle = "#fff"; x.lineWidth = 10; x.strokeRect(-185, -95, 370, 190); x.fillStyle = "#fff"; x.font = "italic 120px 'Russo One'"; x.fillText(`${r.rank}-RANK`, 0, 20); x.font = "40px Bangers"; x.fillText(r.title, 0, 75); x.restore();
  x.fillStyle = "#ffe600"; x.font = "italic 170px 'Russo One'"; x.fillText(String(s.score), 540, 1450); x.font = "56px Bangers"; x.fillStyle = "#fff"; x.fillText(`${name.toUpperCase()} · ${s.rescued} RESCUED · ${s.nearMisses} NEAR-MISSES · x${s.maxCombo}`, 540, 1540);
  x.fillStyle = "#ff2d4a"; x.fillRect(0, 1700, 1080, 140); x.fillStyle = "#fff"; x.font = "italic 54px 'Russo One'"; x.fillText("UNDER PARIS 2 — COMING TO NETFLIX 2027", 540, 1790);
  for (let y = 0; y < 1920; y += 18) { x.fillStyle = "#ffe600"; x.fillRect(0, y, 18, 9); x.fillRect(1062, y + 9, 18, 9); }
  const id = x.getImageData(0, 0, 1080, 1920), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 34; d[i] = d[i]! + n; d[i + 1] = d[i + 1]! + n; d[i + 2] = d[i + 2]! + n; } x.putImageData(id, 0, 0);
  return c.toDataURL("image/png");
}

function splat(x: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  x.fillStyle = "#b3001b"; x.beginPath();
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = r * (0.55 + ((i * 37) % 10) / 22); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7); }
  x.fill(); for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = r * (0.9 + (i % 4) * 0.15); x.beginPath(); x.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.75, 6 + (i % 5) * 4, 0, 7); x.fill(); }
}
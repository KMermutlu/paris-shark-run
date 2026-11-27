import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { Engine, type GameOverStats, type HudState, type Mode } from "@/game/engine";
import { BOATS } from "@/game/physics";
import { Hud } from "./Hud";
import { GameOver } from "./GameOver";
import { RAMPAGE_UNLOCK, addNearMiss, addScore, getLeaderboard, getNearMisses, type LbEntry } from "./storage";

type Screen = "attract" | "playing" | "over";
const EMPTY: HudState = { time: 60, score: 0, multiplier: 1, combo: 0, comboProgress: 0, speed: 0, boost: 1, arrowAngle: 0, carrying: 0, status: "", danger: false };

export function ArcadeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null); const engine = useRef<Engine | null>(null);
  const [screen, setScreen] = useState<Screen>("attract"); const [hud, setHud] = useState(EMPTY);
  const [mode, setMode] = useState<Mode>("arcade"); const [boat, setBoat] = useState(0);
  const [muted, setMuted] = useState(false); const [paused, setPaused] = useState(false);
  const [callouts, setCallouts] = useState<{ id: number; text: string }[]>([]);
  const [stats, setStats] = useState<GameOverStats | null>(null); const [snap, setSnap] = useState<string | null>(null);
  const [lb, setLb] = useState<LbEntry[]>([]); const [near, setNear] = useState(0); const [touch, setTouch] = useState(false);
  const [challenge, setChallenge] = useState<{ name: string; score: number; rescued: number } | null>(null);
  const [name, setName] = useState(""); const [today, setToday] = useState("");

  useEffect(() => {
    setLb(getLeaderboard()); setNear(getNearMisses()); setTouch(window.matchMedia("(pointer: coarse)").matches);
    setToday(new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase());
    setName(localStorage.getItem("up2-name") ?? "");
    const q = new URLSearchParams(window.location.search), beat = Number(q.get("beat"));
    if (q.get("beat") && !Number.isNaN(beat)) setChallenge({ name: (q.get("name") ?? "A friend").slice(0, 20), score: beat, rescued: Number(q.get("rescued")) || 0 });
    const e = new Engine(canvasRef.current!, {
      onHud: setHud,
      onCallout: (text) => { const id = Math.random(); setCallouts((c) => [...c.slice(-2), { id, text }]); setTimeout(() => setCallouts((c) => c.filter((x) => x.id !== id)), 1100); },
      onNearMiss: () => setNear(addNearMiss()),
      onGameOver: (s) => { setSnap(e.snapshot()); setStats(s); setScreen("over"); },
    });
    engine.current = e; return () => e.destroy();
  }, []);

  const unlocked = near >= RAMPAGE_UNLOCK;
  const start = useCallback(() => { setPaused(false); setScreen("playing"); requestAnimationFrame(() => engine.current?.start(mode, BOATS[boat]!.id)); }, [mode, boat]);
  const saveName = (n: string) => { setName(n); localStorage.setItem("up2-name", n); };
  const leaveOver = (next: () => void) => { if (stats) setLb(addScore({ name: name || "Rescuer", score: stats.score, rescued: stats.rescued })); next(); };
  useEffect(() => { const k = (ev: KeyboardEvent) => { if (screen === "attract" && ev.key === "Enter") start(); if (screen === "playing" && ev.key.toLowerCase() === "p") { setPaused((p) => { engine.current?.setPaused(!p); return !p; }); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [screen, start]);
  const b = BOATS[boat]!;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background font-display text-foreground">
      <canvas id="game-canvas" ref={canvasRef} className={`absolute inset-0 h-full w-full ${screen === "attract" ? "invisible" : ""}`} />
      {screen !== "attract" && <Hud hud={hud} muted={muted} paused={paused} touch={touch}
        onMute={() => { setMuted(!muted); engine.current?.setMuted(!muted); }}
        onPause={() => { setPaused(!paused); engine.current?.setPaused(!paused); }}
        onTouch={(i) => engine.current?.setTouchInput(i)} callouts={callouts} />}
      {screen === "over" && stats && <GameOver stats={stats} snapshot={snap} name={name} onName={saveName} onAgain={() => leaveOver(start)} onMenu={() => leaveOver(() => setScreen("attract"))} />}

      {screen === "attract" && (
        <div className="absolute inset-0 overflow-y-auto">
          <div className="film-grain pointer-events-none absolute inset-0 z-10 opacity-40" />
          <div className="hazard-stripes pointer-events-none absolute inset-x-0 top-0 h-2" />
          <div className="animate-wave pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: "repeating-radial-gradient(circle at 30% 40%, var(--primary) 0 2px, transparent 3px 60px), repeating-linear-gradient(170deg, transparent 0 30px, color-mix(in oklab, var(--primary) 25%, transparent) 30px 32px)" }} />
          <svg viewBox="0 0 300 100" className="animate-patrol pointer-events-none absolute bottom-[18%] left-0 w-[34vw] max-w-md opacity-50">
            <path d="M10 50 Q90 15 200 40 L240 20 L232 48 Q260 55 290 30 L280 60 L290 85 Q260 62 232 58 Q160 90 40 60 Z M130 38 L150 2 L170 40Z" className="fill-ink" />
          </svg>
          <div className="relative mx-auto flex min-h-full max-w-4xl flex-col items-center gap-5 px-4 py-6">
            {challenge && (
              <div className="comic-panel w-full -rotate-1 bg-destructive px-4 py-3 text-center text-destructive-foreground">
                <span className="font-comic text-2xl tracking-wide text-secondary">CHALLENGE ALERT: </span>
                {challenge.name} rescued {challenge.rescued} Parisians ({challenge.score.toLocaleString()} pts) — Beat their score before Lilith gets you!
              </div>
            )}
            <header className="text-center">
              <p className="font-comic text-2xl tracking-widest text-destructive">NETFLIX PRESENTS</p>
              <h1 className="title-distress text-6xl italic leading-none text-foreground md:text-8xl">UNDER PARIS <span className="text-destructive">2</span></h1>
              <p className="mt-1 text-sm tracking-[0.5em] text-primary md:text-base">— PARIS IS DROWNED —</p>
              <p className="-rotate-2 font-comic text-4xl tracking-wide text-secondary text-stroke md:text-5xl">ARCADE RESCUE</p>
            </header>
            <div role="tablist" className="flex flex-wrap justify-center gap-2">
              {([["arcade", "ARCADE RUN"], ["daily", `DAILY PARIS ALERT · ${today}`], ["rampage", "LILITH RAMPAGE MODE"]] as const).map(([m, l]) => {
                const locked = m === "rampage" && !unlocked;
                return (
                  <button key={m} role="tab" aria-selected={mode === m} disabled={locked} onClick={() => setMode(m)}
                    className={`comic-panel px-3 py-2 text-sm italic ${mode === m ? "bg-secondary text-secondary-foreground" : "bg-card text-foreground"} ${locked ? "opacity-70" : ""}`}>
                    {locked && <Lock className="mr-1 inline h-4 w-4" />}{l}
                    {m === "rampage" && !unlocked && <span className="block text-[10px] text-destructive">{near}/{RAMPAGE_UNLOCK} NEAR-MISSES TO UNLOCK</span>}
                  </button>
                );
              })}
            </div>
            <section aria-label="Choose your boat" className="flex items-center gap-3">
              <button aria-label="Previous boat" onClick={() => setBoat((boat + 2) % 3)} className="comic-panel bg-card p-2"><ChevronLeft /></button>
              <div className="comic-panel w-72 bg-card p-4 text-center">
                <svg viewBox="-40 -20 80 40" className="mx-auto h-20 w-40">
                  <path d="M32 0 L10 -16 L-26 -14 L-26 14 L10 16Z" fill={b.color} stroke="black" strokeWidth="3" />
                  {b.id === "zodiac" ? <g><path d="M-14 -15 L-8 -15 L-18 15 L-24 15Z M2 -16 L8 -16 L-2 15 L-8 15Z" className="fill-ink" /><rect x="-33" y="-11" width="7" height="7" className="fill-ink" /><rect x="-33" y="4" width="7" height="7" className="fill-ink" /></g>
                    : <rect x="-10" y="-7" width="16" height="14" fill="white" />}
                  {b.id === "police" && <g className="animate-blink"><rect x="-6" y="-10" width="8" height="5" fill="#1e6bff" /><rect x="-6" y="5" width="8" height="5" fill="#ff1e3c" /></g>}
                  {b.id === "hydrofoil" && <circle r="14" fill="none" stroke="#00e0ff" strokeWidth="1.5" className="animate-pulse" />}
                </svg>
                <div className="text-xl italic text-primary">{b.name.toUpperCase()}</div>
                <div className="font-comic text-lg tracking-wide text-secondary">{b.tag}</div>
                <div className="mt-2 space-y-1 text-left text-[10px]">
                  {[["SPEED", b.maxSpeed / 500], ["DRIFT", 1 - b.grip + 0.4], ["SONAR", b.sonar / 1.8]].map(([l, v]) => (
                    <div key={l} className="flex items-center gap-2"><span className="w-12">{l}</span><div className="h-2 flex-1 border border-ink bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(1, Number(v)) * 100}%` }} /></div></div>
                  ))}
                </div>
                <div className="mt-2 flex justify-center gap-1">{BOATS.map((_, i) => <span key={i} className={`h-2 w-2 rounded-full ${i === boat ? "bg-secondary" : "bg-muted"}`} />)}</div>
              </div>
              <button aria-label="Next boat" onClick={() => setBoat((boat + 1) % 3)} className="comic-panel bg-card p-2"><ChevronRight /></button>
            </section>
            <button onClick={start} className="comic-panel bg-destructive px-8 py-3 text-3xl italic text-destructive-foreground"><span className="animate-blink">PRESS START</span> / LAUNCH BOAT</button>
            <p className="text-center text-xs text-muted-foreground">WASD / Arrows to steer · SPACE drift · SHIFT boost · P pause. Grab survivors, drop them at the green safe zone, dodge Lilith.</p>
            <section aria-label="Top 5" className="comic-panel w-full bg-card px-4 py-2">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                <span className="font-comic text-xl tracking-wide text-secondary">TOP 5</span>
                {lb.length === 0 ? <span className="text-muted-foreground">No runs yet — be the first hero of Paris.</span> :
                  lb.map((e, i) => <span key={i}><span className="text-primary">{i + 1}.</span> {e.name} <span className="text-secondary">{e.score.toLocaleString()}</span></span>)}
              </div>
            </section>
            <p className="font-comic text-lg tracking-widest text-destructive">UNDER PARIS 2 — COMING TO NETFLIX 2027</p>
          </div>
        </div>
      )}
      <Toaster position="top-center" />
    </main>
  );
}

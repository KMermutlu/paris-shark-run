import { useRef } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { HudState } from "@/game/engine";
import type { Input } from "@/game/physics";

export function Hud({ hud, muted, paused, onMute, onPause, touch, onTouch, callouts }: { hud: HudState; muted: boolean; paused: boolean; onMute: () => void; onPause: () => void; touch: boolean; onTouch: (i: Partial<Input>) => void; callouts: { id: number; text: string }[] }) {
  const low = hud.time < 10;
  return (
    <div className="pointer-events-none absolute inset-0 select-none font-display">
      <div className="film-grain absolute inset-0 opacity-30" />
      <div className="hazard-stripes absolute inset-x-0 top-0 h-1.5 opacity-80" />
      <div className="absolute left-3 top-3 flex flex-col gap-2">
        <div className="comic-panel bg-card px-3 py-1"><div className="text-xs text-muted-foreground">SCORE</div><div className="text-3xl italic text-secondary text-stroke">{hud.score.toLocaleString()}</div></div>
        <div className="flex items-center gap-2">
          <span className={`comic-panel px-2 py-0.5 text-xl italic ${hud.multiplier > 1 ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"}`}>x{hud.multiplier}</span>
          <div className="comic-panel h-4 w-32 bg-muted"><div className="h-full bg-secondary transition-all" style={{ width: `${hud.comboProgress * 100}%` }} /></div>
          <span className="text-sm text-secondary">{hud.combo} STREAK</span>
        </div>
        <div className="text-sm text-primary">ON BOARD: {"🛟".repeat(hud.carrying)}{"·".repeat(3 - hud.carrying)}</div>
      </div>
      <div className="absolute left-1/2 top-2 flex -translate-x-1/2 flex-col items-center">
        <div className={`text-6xl italic tabular-nums text-stroke md:text-7xl ${low ? "animate-pulse text-destructive" : "text-secondary"}`}>{hud.time.toFixed(1)}</div>
        <svg width="80" height="80" viewBox="-50 -50 100 100" style={{ transform: `rotate(${hud.arrowAngle + Math.PI / 2}rad)` }} className="drop-shadow-[4px_4px_0_var(--ink)]">
          <polygon points="0,-44 30,6 12,6 12,40 -12,40 -12,6 -30,6" className={hud.carrying ? "fill-success" : "fill-secondary"} stroke="var(--ink)" strokeWidth="5" />
          <polygon points="0,-44 30,6 12,6 0,-20" fill="white" opacity="0.35" />
        </svg>
      </div>
      <div className="pointer-events-auto absolute right-3 top-3 flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <button aria-label={muted ? "Unmute" : "Mute"} onClick={onMute} className="comic-panel bg-card p-2 text-primary">{muted ? <VolumeX /> : <Volume2 />}</button>
          <button aria-label={paused ? "Resume" : "Pause"} onClick={onPause} className="comic-panel bg-card p-2 text-secondary">{paused ? <Play /> : <Pause />}</button>
        </div>
        <div className={`comic-panel flex w-60 items-center gap-2 p-2 ${hud.danger ? "bg-destructive" : "bg-card"}`}>
          <SophiaPortrait />
          <div><div className="flex items-center gap-1 text-[10px] text-secondary"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-destructive" />CH.16 · DR. SOPHIA ASSALAS</div><div className="text-xs leading-tight text-foreground">{hud.status.replace("Sophia: ", "")}</div></div>
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 w-64 -translate-x-1/2">
        <div className="mb-1 flex justify-between text-xs text-primary"><span>SPEED</span><span>BOOST</span></div>
        <div className="comic-panel h-5 bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(100, hud.speed * 100)}%` }} /></div>
        <div className="comic-panel mt-1 h-3 bg-muted"><div className="h-full bg-destructive" style={{ width: `${hud.boost * 100}%` }} /></div>
      </div>
      {callouts.map((c) => <div key={c.id} className="animate-callout absolute left-1/2 top-1/3 -translate-x-1/2 whitespace-nowrap font-comic text-5xl tracking-wide text-secondary text-stroke md:text-7xl">{c.text}</div>)}
      {touch && <TouchControls onTouch={onTouch} />}
      {paused && <div className="absolute inset-0 flex items-center justify-center bg-background/70 text-6xl italic text-secondary text-stroke">PAUSED</div>}
    </div>
  );
}

export function SophiaPortrait() {
  return (
    <div className="relative h-14 w-14 shrink-0 overflow-hidden border-2 border-ink bg-muted">
      <svg viewBox="0 0 48 48" className="h-full w-full">
        <rect width="48" height="48" className="fill-primary" opacity="0.25" />
        <path d="M4 48 C6 34 42 34 44 48Z" fill="#14181c" />
        <path d="M10 40 L18 36 L24 44 L30 36 L38 40" stroke="#ffd400" strokeWidth="2" fill="none" />
        <path d="M13 22 C11 8 37 8 35 22 C36 30 33 33 32 28 L16 28 C15 33 12 30 13 22Z" fill="#3b2216" />
        <ellipse cx="24" cy="25" rx="8.5" ry="10" fill="#e8b994" />
        <rect x="13" y="17" width="22" height="8" rx="3" fill="#0b2a33" stroke="#000" strokeWidth="1.2" />
        <rect x="15" y="18.5" width="8" height="5" rx="1.5" fill="#00e0ff" opacity="0.7" />
        <rect x="25" y="18.5" width="8" height="5" rx="1.5" fill="#00e0ff" opacity="0.7" />
        <path d="M21 31 Q24 32.5 27 31" stroke="#000" strokeWidth="1.2" fill="none" />
        <path d="M33 26 Q38 30 30 34" stroke="#222" strokeWidth="2" fill="none" />
        <circle cx="30" cy="34" r="1.8" fill="#ff2d4a" />
      </svg>
      <div className="animate-static pointer-events-none absolute inset-0 film-grain" />
      <div className="absolute bottom-0 left-0 right-0 flex h-3 items-end gap-px bg-ink/60 px-0.5">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="animate-freq w-1 bg-success" style={{ height: "100%", animationDelay: `${(i * 0.07) % 0.5}s`, animationDuration: `${0.25 + (i % 4) * 0.08}s` }} />)}
      </div>
    </div>
  );
}

function TouchControls({ onTouch }: { onTouch: (i: Partial<Input>) => void }) {
  const base = useRef<HTMLDivElement>(null); const knob = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const m = Math.hypot(dx, dy), max = r.width / 2; if (m > max) { dx *= max / m; dy *= max / m; }
    knob.current!.style.transform = `translate(${dx}px,${dy}px)`; onTouch({ steer: dx / max, throttle: Math.max(0.3, -dy / max + 0.6) });
  };
  const end = () => { knob.current!.style.transform = ""; onTouch({ steer: 0, throttle: 0 }); };
  return (
    <>
      <div ref={base} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => e.buttons && move(e)} onPointerUp={end} onPointerCancel={end}
        className="pointer-events-auto absolute bottom-6 left-6 flex h-32 w-32 touch-none items-center justify-center rounded-full border-4 border-ink bg-card/60">
        <div ref={knob} className="h-14 w-14 rounded-full border-4 border-ink bg-primary" />
      </div>
      <div className="pointer-events-auto absolute bottom-6 right-6 flex flex-col gap-3">
        <button onPointerDown={() => onTouch({ boost: true })} onPointerUp={() => onTouch({ boost: false })} onPointerLeave={() => onTouch({ boost: false })} className="comic-panel h-16 w-16 touch-none rounded-full bg-destructive font-comic text-xl text-destructive-foreground">BOOST</button>
        <button onPointerDown={() => onTouch({ drift: true })} onPointerUp={() => onTouch({ drift: false })} onPointerLeave={() => onTouch({ drift: false })} className="comic-panel h-16 w-16 touch-none rounded-full bg-secondary font-comic text-xl text-secondary-foreground">DRIFT</button>
      </div>
    </>
  );
}

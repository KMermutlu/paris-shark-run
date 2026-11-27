import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { GameOverStats } from "@/game/engine";
import { emojiCard, makeStoryCard, rankFor } from "@/game/shareCard";

export function GameOver({ stats, snapshot, name, onName, onAgain, onMenu }: { stats: GameOverStats; snapshot: string | null; name: string; onName: (n: string) => void; onAgain: () => void; onMenu: () => void }) {
  const r = rankFor(stats.score); const [card, setCard] = useState<string | null>(null);
  useEffect(() => { makeStoryCard(stats, snapshot, name || "Rescuer").then(setCard); }, [stats, snapshot, name]);
  const copy = async () => {
    const u = new URL(window.location.origin + window.location.pathname);
    u.searchParams.set("beat", String(stats.score)); u.searchParams.set("rescued", String(stats.rescued)); u.searchParams.set("name", name || "Rescuer");
    try { await navigator.clipboard.writeText(emojiCard(stats, u.toString())); toast.success("Copied! Send it to a friend."); } catch { toast.error("Couldn't copy — your browser blocked it."); }
  };
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-background/85 p-4 font-display">
      <div className="comic-panel relative w-full max-w-3xl bg-card p-6">
        <div className="film-grain pointer-events-none absolute inset-0 opacity-30" /><div className="hazard-stripes absolute inset-x-0 top-0 h-2" />
        <h2 className="title-distress text-center text-5xl italic text-destructive">TIME UP!</h2>
        <p className="text-center text-xs tracking-[0.5em] text-primary">UNDER PARIS 2 — PARIS IS DROWNED</p>
        <div className="mt-4 grid gap-6 md:grid-cols-[1fr_180px]">
          <div>
            <div className="relative inline-block">
              <svg viewBox="0 0 200 120" className="absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)] fill-destructive opacity-80" aria-hidden>
                <path d="M100 20 C130 10 150 30 170 25 C190 22 195 45 180 55 C200 70 185 95 160 90 C150 110 120 105 105 100 C80 115 50 105 40 90 C15 95 5 70 20 60 C0 45 15 20 40 28 C55 10 80 25 100 20Z" />
                <circle cx="190" cy="15" r="6" /><circle cx="12" cy="108" r="8" /><circle cx="180" cy="110" r="4" /><circle cx="25" cy="10" r="3" /><path d="M150 92 L156 118 L160 92Z" /><path d="M60 100 L63 120 L67 100Z" />
              </svg>
              <div className="comic-panel relative -rotate-6 border-dashed bg-background/30 px-6 py-2 text-center text-destructive-foreground">
                <div className="text-5xl italic text-stroke">{r.rank}-RANK</div><div className="font-comic text-2xl tracking-wide">{r.title}</div>
              </div>
            </div>
            <div className="mt-4 text-5xl italic text-secondary text-stroke">{stats.score.toLocaleString()} PTS</div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[["Survivors Rescued", stats.rescued], ["Lilith Near-Misses", stats.nearMisses], ["Max Combo", `x${stats.maxCombo}`]].map(([l, v]) => (
                <div key={l} className="comic-panel bg-muted p-2"><dd className="text-3xl text-primary">{v}</dd><dt className="text-[10px] text-muted-foreground">{String(l).toUpperCase()}</dt></div>
              ))}
            </dl>
            <label className="mt-4 block text-xs text-muted-foreground">YOUR NAME
              <input value={name} maxLength={16} onChange={(e) => onName(e.target.value)} className="comic-panel mt-1 block w-full bg-background px-2 py-1 text-foreground" placeholder="Rescuer" />
            </label>
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={onAgain} className="comic-panel bg-secondary px-5 py-2 text-xl italic text-secondary-foreground">PLAY AGAIN</button>
              <button onClick={copy} className="comic-panel bg-primary px-4 py-2 text-primary-foreground">COPY CHALLENGE LINK</button>
              <a href={card ?? undefined} download="under-paris-2-story.png" className={`comic-panel bg-destructive px-4 py-2 text-destructive-foreground ${card ? "" : "pointer-events-none opacity-50"}`}>DOWNLOAD 9:16 STORY CARD</a>
              <button onClick={onMenu} className="px-2 text-sm text-muted-foreground underline">Main menu</button>
            </div>
          </div>
          <div className="comic-panel aspect-[9/16] w-full bg-muted">{card ? <img src={card} alt="Story card preview" className="h-full w-full object-cover" /> : <div className="p-4 text-xs">Rendering…</div>}</div>
        </div>
      </div>
    </div>
  );
}
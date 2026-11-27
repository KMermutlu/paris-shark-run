import { createFileRoute } from "@tanstack/react-router";
import { ArcadeGame } from "@/components/arcade/ArcadeGame";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Under Paris 2: Arcade Rescue — Outrun Lilith" },
      { name: "description", content: "Speed through flooded Paris, rescue survivors and dodge Lilith in this arcade game for Under Paris 2, coming to Netflix 2027." },
      { property: "og:title", content: "Under Paris 2: Arcade Rescue" },
      { property: "og:description", content: "Rescue Parisians, dodge Lilith, and challenge your friends to beat your score." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ArcadeGame,
});
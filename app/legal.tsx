import type { ReactNode } from "react";

import { GAME } from "@/game/config";

// The legal pages of a game, drawn in the game's own look. The kit writes them; the agent does not remove them.
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  const L = GAME.look;
  return (
    <main style={{ minHeight: "100dvh", background: L.background, color: L.ink, fontFamily: L.font, padding: "32px 20px 64px" }}>
      <div style={{ maxWidth: 680, margin: "0 auto", lineHeight: 1.6, fontSize: 16 }}>
        <a href="/" style={{ color: L.accent, textDecoration: "none", fontWeight: 700, display: "inline-flex", alignItems: "center", minHeight: 40 }}>
          ← {GAME.title}
        </a>
        <h1 style={{ fontSize: 30, margin: "18px 0 12px" }}>{title}</h1>
        {children}
      </div>
    </main>
  );
}

/** Who runs the game — from the owner's brand in Apiway (APIWAY_OWNER_NAME / APIWAY_OWNER_CONTACT), else a neutral line. */
export function operator(): { name: string; contact: string } {
  return { name: process.env.APIWAY_OWNER_NAME || "the creator of this game", contact: process.env.APIWAY_OWNER_CONTACT || "" };
}

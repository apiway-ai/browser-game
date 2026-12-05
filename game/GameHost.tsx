"use client";

// The page around the game: it mounts the game (Phaser or Three.js, game/start.ts) and draws what the canvas does not — the name for the
// leaderboard, the leaderboard itself, sharing, «add to Home Screen», the wrong-device notice and the small
// legal footer. Everything is drawn in GAME.look, never in the Apiway style.
import QRCode from "qrcode";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { on } from "./bus";
import { GAME, type Platform } from "./config";
import { nickname, setNickname, topScores, type Row } from "./engine/scores";

type Overlay = null | "leaderboard" | "nickname";

const L = GAME.look;
const T = GAME.texts;

export function GameHost({ badge }: { badge: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [toast, setToast] = useState("");
  const [over, setOver] = useState(false);
  const [device, setDevice] = useState<"ok" | "phone-on-desktop" | "desktop-on-phone">("ok");
  const [install, setInstall] = useState<null | "ios" | "android">(null);
  const [qr, setQr] = useState("");
  const installEvent = useRef<{ prompt: () => Promise<void> } | null>(null);

  useEffect(() => {
    const touch = matchMedia("(pointer: coarse)").matches;
    const small = Math.min(screen.width, screen.height) < 820;
    const phone = touch && small;
    const d = (GAME.platform as Platform) === "phone" && !phone ? "phone-on-desktop" : (GAME.platform as Platform) === "desktop" && phone ? "desktop-on-phone" : "ok";
    setDevice(d);
    if (d !== "desktop-on-phone") {
      let game: { destroy: (b: boolean) => void } | null = null;
      let alive = true;
      void import("./start").then(async ({ startGame }) => {
        if (!alive || !mount.current) return;
        const started = await startGame(mount.current);
        if (alive) game = started;
        else started.destroy(true);
      });
      if (d === "phone-on-desktop") void QRCode.toDataURL(location.href, { margin: 1, width: 220 }).then(setQr);
      // Offline: the game is kept on the phone after the first visit.
      if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      return () => {
        alive = false;
        game?.destroy(true);
      };
    }
  }, []);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      installEvent.current = e as unknown as { prompt: () => Promise<void> };
      setInstall("android");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const offs = [
      on("game-over", ({ score }) => {
        setOver(true);
        // After the first scored game, once: a name for the leaderboard. Never before playing, never an e-mail.
        if (score > 0 && !nickname() && !localStorage.getItem("game.askedName")) {
          localStorage.setItem("game.askedName", "1");
          setOverlay("nickname");
        }
        if (!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent)) setInstall("ios");
      }),
      on("open-leaderboard", () => {
        setOverlay("leaderboard");
        setRows(null);
        void topScores().then(setRows);
      }),
      on("share", () => void share()),
    ];
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      offs.forEach((off) => off());
    };
  }, []);

  async function share() {
    const url = location.origin;
    try {
      if (navigator.share) return await navigator.share({ title: GAME.title, url });
      await navigator.clipboard.writeText(url);
      flashToast(T.copied);
    } catch {
      /* the person closed the share sheet */
    }
  }

  function flashToast(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 1800);
  }

  return (
    <div data-game-draft={GAME.draft ? "1" : undefined} data-game-platform={GAME.platform} style={{ position: "fixed", inset: 0, background: L.background, fontFamily: L.font, color: L.ink, overflow: "hidden", userSelect: "none", touchAction: "none" }}>
      <div ref={mount} style={{ position: "absolute", inset: 0, display: device === "desktop-on-phone" ? "none" : "block" }} />

      {device === "desktop-on-phone" ? (
        <Center>
          <h1 style={{ fontSize: 30, margin: 0 }}>{GAME.title}</h1>
          <p style={{ color: L.inkMuted, margin: "12px 0 24px" }}>{T.forDesktop}</p>
          <Btn onClick={() => void navigator.clipboard?.writeText(location.href).then(() => flashToast(T.copied))}>{T.sendLink}</Btn>
        </Center>
      ) : null}

      {device === "phone-on-desktop" && qr ? (
        <div style={{ position: "absolute", right: 24, bottom: 56, background: L.panel, borderRadius: L.radius, padding: 14, textAlign: "center", width: 172 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" width={144} height={144} style={{ borderRadius: 8, background: "#fff" }} />
          <div style={{ fontSize: 13, marginTop: 8, color: L.inkMuted }}>{T.playOnPhone}</div>
        </div>
      ) : null}

      {install && over ? (
        <div style={{ position: "absolute", left: 12, right: 12, bottom: 44, margin: "0 auto", maxWidth: 420, background: L.panel, borderRadius: L.radius, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 24px #0006" }}>
          <div style={{ flex: 1, fontSize: 14 }}>
            <b>{T.install}</b>
            {install === "ios" ? <div style={{ color: L.inkMuted, marginTop: 2 }}>{T.installIos} ⬆</div> : null}
          </div>
          {install === "android" ? (
            <Btn small onClick={() => void installEvent.current?.prompt().then(() => setInstall(null))}>
              {T.installAndroid}
            </Btn>
          ) : null}
          <button onClick={() => setInstall(null)} style={{ ...plain, fontSize: 20, color: L.inkMuted }} aria-label="Close">
            ✕
          </button>
        </div>
      ) : null}

      {overlay === "leaderboard" ? (
        <Modal onClose={() => setOverlay(null)}>
          <h2 style={{ margin: "0 0 14px", fontSize: 26 }}>{T.leaderboard}</h2>
          {rows === null ? (
            <p style={{ color: L.inkMuted }}>…</p>
          ) : (
            <ol style={{ listStyle: "none", padding: 0, margin: 0, maxHeight: "55vh", overflowY: "auto" }}>
              {rows.map((r, i) => (
                <li key={i} style={{ display: "flex", gap: 12, padding: "8px 10px", borderRadius: 12, background: r.me ? `${L.accent}33` : "transparent", fontWeight: r.me ? 700 : 400 }}>
                  <span style={{ width: 28, color: i < 3 ? L.accent : L.inkMuted }}>{i + 1}</span>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.nickname}</span>
                  <span>{r.score}</span>
                </li>
              ))}
            </ol>
          )}
          {!nickname() ? (
            <div style={{ marginTop: 16 }}>
              <Btn onClick={() => setOverlay("nickname")}>{T.nickname}</Btn>
            </div>
          ) : null}
        </Modal>
      ) : null}

      {overlay === "nickname" ? <NicknameModal onDone={() => setOverlay(null)} /> : null}

      {toast ? (
        <div style={{ position: "absolute", top: 20, left: "50%", transform: "translateX(-50%)", background: L.panel, padding: "10px 18px", borderRadius: 999, fontSize: 15, whiteSpace: "nowrap" }}>{toast}</div>
      ) : null}

      <footer style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 6, fontSize: 11, color: L.inkMuted, opacity: 0.75 }}>
        <span>{T.age}</span>
        <a href="/terms" style={{ color: "inherit", display: "inline-flex", alignItems: "center", minWidth: 40, minHeight: 40, justifyContent: "center" }}>
          {T.terms}
        </a>
        <a href="/privacy" style={{ color: "inherit", display: "inline-flex", alignItems: "center", minWidth: 40, minHeight: 40, justifyContent: "center" }}>
          {T.privacy}
        </a>
        {badge && over ? (
          <a href="https://apiway.ai/app-factory?from=game" target="_blank" rel="noreferrer" style={{ color: "inherit", display: "inline-flex", alignItems: "center", minWidth: 40, minHeight: 40, justifyContent: "center" }}>
            {T.madeWith}
          </a>
        ) : null}
      </footer>
    </div>
  );
}

function NicknameModal({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState(nickname());
  return (
    <Modal onClose={onDone}>
      <h2 style={{ margin: "0 0 14px", fontSize: 24 }}>{T.nickname}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) setNickname(name);
          onDone();
        }}
        style={{ display: "flex", gap: 10 }}
      >
        <input
          autoFocus
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: 1, fontSize: 18, padding: "12px 14px", borderRadius: 12, border: "none", background: "#ffffff1f", color: L.ink, fontFamily: L.font, userSelect: "text" }}
        />
        <Btn type="submit">{T.save}</Btn>
      </form>
    </Modal>
  );
}

const plain: CSSProperties = { background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" };

function Btn({ children, onClick, small, type = "button" }: { children: ReactNode; onClick?: () => void; small?: boolean; type?: "button" | "submit" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      style={{ ...plain, background: L.accent, color: "#1a1a2e", fontWeight: 700, fontSize: small ? 15 : 18, padding: small ? "10px 14px" : "14px 22px", borderRadius: L.radius, boxShadow: "0 5px 0 #0004", whiteSpace: "nowrap" }}
    >
      {children}
    </button>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>{children}</div>;
}

function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{ position: "absolute", inset: 0, background: "#000a", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 10 }}>
      <div style={{ background: L.panel, borderRadius: L.radius, padding: 22, width: "100%", maxWidth: 420, position: "relative" }}>
        <button onClick={onClose} style={{ ...plain, position: "absolute", right: 14, top: 10, fontSize: 22, color: L.inkMuted }} aria-label="Close">
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

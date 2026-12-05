// What a strategy game draws over its canvas, as plain DOM in GAME.look: resources and time on top, the selection and
// its command buttons (with their hotkeys) at the bottom, the drag-select box, short notices, and the menu / pause /
// game-over screens. The game decides what is in it; this file only draws.
import { emit } from "../bus";
import { GAME } from "../config";
import { isMuted, setMuted } from "../engine/sfx";

const L = GAME.look;
const T = GAME.texts;

export type Command = { key: string; label: string; cost?: number; disabled?: boolean; hint?: string; run: () => void };
export type RtsScreen = "menu" | "play" | "paused" | "over";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, css: string, parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.style.cssText = css;
  if (text !== undefined) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

const btn = `background:${L.accent};color:#111;font:700 20px ${L.font};border:none;border-radius:${L.radius}px;padding:14px 28px;cursor:pointer;white-space:nowrap`;
const ghost = `background:${L.panel};color:${L.ink};font:600 17px ${L.font};border:none;border-radius:${L.radius}px;padding:12px 22px;cursor:pointer;white-space:nowrap`;

export class RtsUi {
  readonly root: HTMLDivElement;
  readonly box: HTMLDivElement;
  private top: HTMLDivElement;
  private bottom: HTMLDivElement;
  private info: HTMLDivElement;
  private commands: HTMLDivElement;
  private notice: HTMLDivElement;
  private panel: HTMLDivElement;
  private noticeTimer = 0;
  private lastCmdKey = "∅";

  constructor(parent: HTMLElement, private onPlay: () => void) {
    this.root = el("div", `position:absolute;inset:0;pointer-events:none;font-family:${L.font};color:${L.ink};user-select:none`, parent);
    this.top = el("div", `position:absolute;top:0;left:0;right:0;display:flex;gap:22px;justify-content:flex-end;padding:10px 18px;background:linear-gradient(#000c,#0000);font-weight:700;font-size:17px;text-shadow:0 1px 3px #000`, this.root);
    this.bottom = el("div", `position:absolute;left:0;right:0;bottom:24px;display:flex;justify-content:center;gap:10px;pointer-events:none`, this.root);
    this.info = el("div", `background:${L.panel}e6;border:1px solid #ffffff22;border-radius:${L.radius}px;padding:10px 14px;min-width:240px;max-width:420px;font-size:14px;pointer-events:auto`, this.bottom);
    this.commands = el("div", `display:grid;grid-template-columns:repeat(4,78px);gap:6px;background:${L.panel}e6;border:1px solid #ffffff22;border-radius:${L.radius}px;padding:8px;pointer-events:auto`, this.bottom);
    this.notice = el("div", `position:absolute;left:50%;top:56px;transform:translateX(-50%);background:#000b;padding:8px 14px;border-left:3px solid ${L.accent2};font-size:16px;opacity:0;transition:opacity .25s;white-space:nowrap`, this.root);
    this.box = el("div", `position:absolute;border:1px solid ${L.good};background:${L.good}22;display:none`, this.root);
    this.panel = el("div", `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#000b;pointer-events:auto;text-align:center;padding:24px`, this.root);
  }

  setTop(parts: string[]): void {
    this.top.innerHTML = parts.map((p) => `<span style="margin-left:22px;white-space:nowrap">${p}</span>`).join("");
  }

  /** The selection's card and its commands. Rebuilt only when the commands change, so a click is never lost. */
  setSelection(title: string, lines: string[], commands: Command[]): void {
    this.info.innerHTML = `<div style="font-weight:800;font-size:16px;margin-bottom:4px">${title}</div>${lines.map((l) => `<div style="color:${L.inkMuted}">${l}</div>`).join("")}`;
    const key = commands.map((c) => `${c.key}${c.label}${c.disabled ? 0 : 1}`).join("|");
    if (key === this.lastCmdKey) return;
    this.lastCmdKey = key;
    this.commands.replaceChildren();
    this.commands.style.display = commands.length ? "grid" : "none";
    for (const c of commands) {
      const b = el("button", `position:relative;height:64px;border-radius:8px;border:1px solid #ffffff33;background:${c.disabled ? "#ffffff10" : "#ffffff1f"};color:${c.disabled ? L.inkMuted : L.ink};font:600 12px ${L.font};cursor:${c.disabled ? "default" : "pointer"};padding:4px;line-height:1.15`, this.commands);
      b.innerHTML = `<span style="position:absolute;top:3px;left:5px;color:${L.accent};font-weight:800">${c.key}</span>${c.label}${c.cost ? `<div style="color:${L.accent};margin-top:2px">◆ ${c.cost}</div>` : ""}`;
      if (c.hint) b.title = c.hint;
      b.onclick = (e) => {
        e.stopPropagation();
        if (!c.disabled) c.run();
      };
    }
  }

  say(text: string, ms = 2200): void {
    this.notice.textContent = text;
    this.notice.style.opacity = "1";
    window.clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => (this.notice.style.opacity = "0"), ms);
  }

  show(screen: RtsScreen, info: { title?: string; score?: number; best?: number; newBest?: boolean; help?: string } = {}): void {
    const playing = screen === "play";
    this.top.style.display = this.bottom.style.display = playing ? "" : "none";
    this.panel.style.display = playing ? "none" : "flex";
    this.panel.replaceChildren();
    if (playing) return;
    const button = (text: string, css: string, fn: (b: HTMLButtonElement) => void) => {
      const b = el("button", css, this.panel, text);
      b.onclick = (e) => {
        e.stopPropagation();
        fn(b);
      };
    };
    if (screen === "menu") {
      el("h1", `margin:0;font-size:clamp(40px,7vw,80px)`, this.panel, GAME.title);
      if (info.best) el("div", `color:${L.inkMuted}`, this.panel, `${T.best}: ${info.best}`);
      button(T.play, btn, this.onPlay);
      button(T.leaderboard, ghost, () => emit("open-leaderboard"));
      button(isMuted() ? "🔇" : "🔊", ghost, (b) => {
        setMuted(!isMuted());
        b.textContent = isMuted() ? "🔇" : "🔊";
      });
      if (info.help) el("div", `color:${L.inkMuted};font-size:14px;max-width:560px;line-height:1.5`, this.panel, info.help);
    } else if (screen === "paused") {
      el("h2", `margin:0;font-size:52px`, this.panel, T.paused);
      button(T.resume, btn, this.onPlay);
    } else {
      el("div", `font-size:40px;font-weight:900`, this.panel, info.title ?? "");
      el("div", `font-size:22px;color:${L.inkMuted}`, this.panel, `${T.score}: ${info.score ?? 0}`);
      el("div", `color:${info.newBest ? L.accent : L.inkMuted};font-weight:700`, this.panel, info.newBest ? T.newBest : `${T.best}: ${info.best ?? 0}`);
      button(T.again, btn, this.onPlay);
      button(T.leaderboard, ghost, () => emit("open-leaderboard"));
      button(T.share, ghost, () => emit("share"));
    }
  }

  destroy(): void {
    this.root.remove();
  }
}

// What a 3D game draws over its canvas, as plain DOM in GAME.look: the menu, pause, game over, the crosshair, health,
// ammo, score, hit markers, the kill feed and — on a phone — the stick and the buttons. Restyle it to the reference.
import { emit } from "../bus";
import { GAME } from "../config";
import { isMuted, setMuted } from "../engine/sfx";

const L = GAME.look;
const T = GAME.texts;

export type Screen = "menu" | "play" | "paused" | "over";

/** The player's control settings, shown in the pause menu (engine3d/controls.ts implements them). */
export type ControlSettings = { sensitivity: number; invertY: boolean; setSensitivity(v: number): void; setInvertY(v: boolean): void };

/** Touch input read by the game every frame. */
export type TouchInput = { move: { x: number; y: number }; look: { x: number; y: number }; fire: boolean; aim: boolean; reload: boolean; swap: boolean };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, css: string, parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.style.cssText = css;
  if (text) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

const btnCss = `background:${L.accent};color:#111;font:700 20px ${L.font};border:none;border-radius:${L.radius}px;padding:14px 28px;cursor:pointer;box-shadow:0 5px 0 #0005;white-space:nowrap`;
const ghostCss = `background:${L.panel};color:${L.ink};font:600 17px ${L.font};border:none;border-radius:${L.radius}px;padding:12px 22px;cursor:pointer;white-space:nowrap`;

export class Hud {
  readonly root: HTMLDivElement;
  readonly touch: TouchInput = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, fire: false, aim: false, reload: false, swap: false };
  private panel: HTMLDivElement;
  private hudBar: HTMLDivElement;
  private health: HTMLDivElement;
  private ammo: HTMLDivElement;
  private score: HTMLDivElement;
  private wave: HTMLDivElement;
  private cross: HTMLDivElement;
  private marker: HTMLDivElement;
  private vignette: HTMLDivElement;
  private feed: HTMLDivElement;
  private banner: HTMLDivElement;
  private radioLine: HTMLDivElement;
  private extra: HTMLDivElement;
  private radioTimer = 0;
  private touchLayer: HTMLDivElement | null = null;

  constructor(parent: HTMLElement, private onPlay: () => void, private settings?: ControlSettings) {
    this.root = el("div", `position:absolute;inset:0;pointer-events:none;font-family:${L.font};color:${L.ink};user-select:none`, parent);
    this.vignette = el("div", `position:absolute;inset:0;opacity:0;transition:opacity .25s;box-shadow:inset 0 0 160px ${L.accent2}`, this.root);
    this.cross = el("div", `position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px;border-radius:50%;border:2px solid ${L.ink}cc;transition:transform .08s`, this.root);
    this.marker = el("div", `position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;opacity:0;transform:rotate(45deg);background:linear-gradient(${L.ink},${L.ink}) center/2px 100% no-repeat,linear-gradient(${L.ink},${L.ink}) center/100% 2px no-repeat;-webkit-mask:radial-gradient(circle,transparent 6px,#000 7px)`, this.root);
    this.hudBar = el("div", `position:absolute;left:24px;right:24px;bottom:28px;display:flex;justify-content:space-between;align-items:flex-end;text-shadow:0 2px 6px #000a`, this.root);
    const left = el("div", "", this.hudBar);
    this.health = el("div", `width:220px;height:12px;border-radius:6px;background:${L.good};box-shadow:0 0 0 2px #0006`, left);
    this.wave = el("div", `font-size:15px;color:${L.inkMuted};margin-top:8px`, left);
    this.ammo = el("div", `font-size:34px;font-weight:800;text-align:right`, this.hudBar);
    this.score = el("div", `position:absolute;top:18px;right:24px;font-size:26px;font-weight:800;text-shadow:0 2px 6px #000a`, this.root);
    this.feed = el("div", `position:absolute;top:60px;right:24px;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:15px`, this.root);
    this.banner = el("div", `position:absolute;top:22%;left:0;right:0;text-align:center;font-size:44px;font-weight:900;opacity:0;transition:opacity .3s;text-shadow:0 4px 12px #000`, this.root);
    this.radioLine = el("div", `position:absolute;left:50%;bottom:90px;transform:translateX(-50%);background:#000b;border-left:3px solid ${L.accent};padding:8px 14px;font-size:17px;opacity:0;transition:opacity .3s;max-width:min(720px,90%);width:max-content`, this.root);
    this.extra = el("div", `font-size:15px;color:${L.accent};margin-top:6px;font-weight:700`, left);
    this.panel = el("div", `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#000a;pointer-events:auto;text-align:center;padding:24px`, this.root);
  }

  show(screen: Screen, info: { score?: number; best?: number; newBest?: boolean } = {}): void {
    const playing = screen === "play";
    this.hudBar.style.display = this.cross.style.display = this.score.style.display = playing || screen === "paused" ? "" : "none";
    if (this.touchLayer) this.touchLayer.style.display = playing ? "" : "none";
    this.panel.style.display = playing ? "none" : "flex";
    this.panel.replaceChildren();
    this.panel.onclick = null;
    if (playing) return;
    if (screen === "menu") {
      el("h1", `margin:0;font-size:clamp(40px,8vw,84px);letter-spacing:.02em`, this.panel, GAME.title);
      if (info.best) el("div", `color:${L.inkMuted}`, this.panel, `${T.best}: ${info.best}`);
      this.button(T.play, btnCss, this.onPlay);
      this.button(T.leaderboard, ghostCss, () => emit("open-leaderboard"));
      this.button(isMuted() ? "🔇" : "🔊", ghostCss, (b) => {
        setMuted(!isMuted());
        b.textContent = isMuted() ? "🔇" : "🔊";
      });
      el("div", `color:${L.inkMuted};font-size:14px;max-width:520px`, this.panel, matchMedia("(pointer: coarse)").matches ? T.controlsTouch : T.controlsDesktop);
    } else if (screen === "paused") {
      el("h2", `margin:0;font-size:52px`, this.panel, T.paused);
      this.button(T.resume, btnCss, this.onPlay);
      this.controlSettings();
      this.panel.onclick = (e) => e.target === this.panel && this.onPlay();
    } else {
      el("div", `font-size:22px;color:${L.inkMuted}`, this.panel, T.score);
      el("div", `font-size:72px;font-weight:900`, this.panel, String(info.score ?? 0));
      el("div", `color:${info.newBest ? L.accent : L.inkMuted};font-weight:700`, this.panel, info.newBest ? T.newBest : `${T.best}: ${info.best ?? 0}`);
      this.button(T.again, btnCss, this.onPlay);
      this.button(T.leaderboard, ghostCss, () => emit("open-leaderboard"));
      this.button(T.share, ghostCss, () => emit("share"));
    }
  }

  /** Mouse sensitivity and invert Y — every game where the player turns a camera has them in the pause menu. */
  private controlSettings(): void {
    const st = this.settings;
    if (!st) return;
    const box = el("div", `display:flex;flex-direction:column;gap:10px;background:${L.panel};padding:14px 18px;border-radius:${L.radius}px;min-width:280px`, this.panel);
    const row = el("label", "display:flex;align-items:center;gap:12px;font-size:15px", box);
    el("span", "white-space:nowrap", row, T.sensitivity);
    const range = el("input", `flex:1;accent-color:${L.accent}`, row);
    Object.assign(range, { type: "range", min: "0.1", max: "4", step: "0.05", value: String(st.sensitivity) });
    const val = el("span", "width:36px;text-align:right", row, st.sensitivity.toFixed(2));
    range.oninput = () => {
      st.setSensitivity(Number(range.value));
      val.textContent = Number(range.value).toFixed(2);
    };
    const inv = el("label", "display:flex;align-items:center;gap:10px;font-size:15px;cursor:pointer", box);
    const cb = el("input", `accent-color:${L.accent}`, inv);
    Object.assign(cb, { type: "checkbox", checked: st.invertY });
    cb.onchange = () => st.setInvertY(cb.checked);
    el("span", "", inv, T.invertY);
    box.onclick = (e) => e.stopPropagation();
  }

  private button(text: string, css: string, fn: (b: HTMLButtonElement) => void): void {
    const b = el("button", css, this.panel, text);
    b.onclick = (e) => {
      e.stopPropagation();
      fn(b);
    };
  }

  set(s: { health: number; maxHealth: number; ammo: number; mag: number; reloading: boolean; weapon: string; score: number; wave: number }): void {
    const k = Math.max(0, s.health / s.maxHealth);
    this.health.style.width = `${220 * k}px`;
    this.health.style.background = k > 0.35 ? L.good : L.accent2;
    this.ammo.innerHTML = s.reloading ? `<span style="font-size:20px">${T.reloading}</span>` : `${s.ammo}<span style="font-size:18px;color:${L.inkMuted}"> / ${s.mag}</span><div style="font-size:13px;color:${L.inkMuted};font-weight:600">${s.weapon}</div>`;
    this.score.textContent = String(s.score);
    this.wave.textContent = `${T.wave} ${s.wave}`;
  }

  aim(on: boolean, spread: number): void {
    this.cross.style.transform = `scale(${on ? 0.6 : 1 + spread * 12})`;
  }

  hit(head: boolean): void {
    this.marker.style.transition = "none";
    this.marker.style.opacity = "1";
    this.marker.style.filter = head ? `drop-shadow(0 0 4px ${L.accent2})` : "none";
    requestAnimationFrame(() => {
      this.marker.style.transition = "opacity .25s";
      this.marker.style.opacity = "0";
    });
  }

  hurt(): void {
    this.vignette.style.opacity = "0.9";
    window.setTimeout(() => (this.vignette.style.opacity = "0"), 180);
  }

  kill(text: string): void {
    const row = el("div", `background:#0008;padding:4px 10px;border-radius:8px;transition:opacity .4s`, this.feed, text);
    window.setTimeout(() => (row.style.opacity = "0"), 2200);
    window.setTimeout(() => row.remove(), 2700);
  }

  /** A line on the radio (a commander, a partner, a narrator) — the story and the hints without a text screen. */
  radio(text: string, ms = 3200, who = T.radioWho): void {
    this.radioLine.innerHTML = `<span style="color:${L.accent};font-weight:800">${who}:</span> ${text}`;
    this.radioLine.style.opacity = "1";
    window.clearTimeout(this.radioTimer);
    this.radioTimer = window.setTimeout(() => (this.radioLine.style.opacity = "0"), ms);
  }

  /** One short line under the health bar: grenades, the objective, a killstreak ready. */
  setExtra(text: string): void {
    this.extra.textContent = text;
  }

  say(text: string, ms = 1600): void {
    this.banner.textContent = text;
    this.banner.style.opacity = "1";
    window.setTimeout(() => (this.banner.style.opacity = "0"), ms);
  }

  /** A stick on the left half, look by dragging on the right half, and fire / aim / reload / swap buttons. */
  enableTouch(): void {
    const layer = (this.touchLayer = el("div", `position:absolute;inset:0;pointer-events:auto;touch-action:none`, this.root));
    layer.style.display = "none";
    const knob = el("div", `position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;background:${L.ink}44;border:2px solid ${L.ink}88;display:none`, layer);
    const btn = (label: string, css: string, key: "fire" | "aim" | "reload" | "swap") => {
      const b = el("div", `position:absolute;display:flex;align-items:center;justify-content:center;border-radius:50%;background:${L.panel}cc;font-weight:800;${css}`, layer, label);
      b.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        this.touch[key] = key === "aim" ? !this.touch.aim : true;
      });
      b.addEventListener("pointerup", () => key === "fire" && (this.touch.fire = false));
      b.addEventListener("pointercancel", () => key === "fire" && (this.touch.fire = false));
    };
    btn("●", `right:28px;bottom:110px;width:96px;height:96px;font-size:34px;background:${L.accent2}cc`, "fire");
    btn("◎", "right:140px;bottom:70px;width:64px;height:64px;font-size:24px", "aim");
    btn("R", "right:40px;bottom:230px;width:56px;height:56px;font-size:20px", "reload");
    btn("⇄", "right:110px;bottom:190px;width:52px;height:52px;font-size:20px", "swap");

    const sticks = new Map<number, { side: "move" | "look"; x: number; y: number }>();
    layer.addEventListener("pointerdown", (e) => {
      const side = e.clientX < innerWidth / 2 ? "move" : "look";
      sticks.set(e.pointerId, { side, x: e.clientX, y: e.clientY });
      if (side === "move") Object.assign(knob.style, { display: "block", left: `${e.clientX}px`, top: `${e.clientY}px` });
    });
    layer.addEventListener("pointermove", (e) => {
      const s = sticks.get(e.pointerId);
      if (!s) return;
      if (s.side === "move") {
        const dx = Math.max(-60, Math.min(60, e.clientX - s.x)) / 60;
        const dy = Math.max(-60, Math.min(60, e.clientY - s.y)) / 60;
        this.touch.move = { x: dx, y: -dy };
        knob.style.transform = `translate(${dx * 30}px,${dy * 30}px)`;
      } else {
        this.touch.look.x += e.clientX - s.x;
        this.touch.look.y += e.clientY - s.y;
        s.x = e.clientX;
        s.y = e.clientY;
      }
    });
    const end = (e: PointerEvent) => {
      const s = sticks.get(e.pointerId);
      sticks.delete(e.pointerId);
      if (s?.side === "move") {
        this.touch.move = { x: 0, y: 0 };
        knob.style.display = "none";
        knob.style.transform = "";
      }
    };
    layer.addEventListener("pointerup", end);
    layer.addEventListener("pointercancel", end);
  }

  destroy(): void {
    this.root.remove();
  }
}

// Sounds made in the browser (Web Audio) — no files to license, nothing to download. Every action gets a sound;
// the mute button is remembered. Music is a quiet loop that starts with the first game.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicTimer: number | null = null;

const MUTE_KEY = "game.muted";

export function isMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    /* private mode */
  }
  if (master) master.gain.value = muted ? 0 : 1;
}

/** Browsers start sound only after a tap: call on the first tap (the Play button does). */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = isMuted() ? 0 : 1;
    master.connect(ctx.destination);
  }
  void ctx.resume();
}

type Tone = { freq: number; to?: number; ms: number; type?: OscillatorType; vol?: number; delay?: number };

function tone({ freq, to, ms, type = "square", vol = 0.12, delay = 0 }: Tone): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay / 1000;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + ms / 1000 + 0.02);
}

function noise(ms: number, vol = 0.18, lowpass = 1800): void {
  if (!ctx || !master) return;
  const len = Math.floor((ctx.sampleRate * ms) / 1000);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}

export const sfx = {
  click: () => tone({ freq: 660, ms: 60, type: "triangle", vol: 0.1 }),
  jump: () => tone({ freq: 380, to: 820, ms: 140, vol: 0.09 }),
  coin: () => {
    tone({ freq: 988, ms: 70, type: "square", vol: 0.07 });
    tone({ freq: 1319, ms: 120, type: "square", vol: 0.07, delay: 60 });
  },
  shoot: () => tone({ freq: 900, to: 300, ms: 90, type: "sawtooth", vol: 0.05 }),
  hit: () => noise(140, 0.22, 1200),
  explode: () => {
    noise(320, 0.3, 900);
    tone({ freq: 140, to: 40, ms: 300, type: "sine", vol: 0.2 });
  },
  merge: (step = 0) => tone({ freq: 440 * Math.pow(2, Math.min(step, 12) / 12), ms: 110, type: "triangle", vol: 0.1 }),
  power: () => [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, ms: 90, type: "square", vol: 0.06, delay: i * 55 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, ms: 180, type: "triangle", vol: 0.12, delay: i * 120 })),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, ms: 140, type: "square", vol: 0.07, delay: i * 80 })),
};

/** A quiet four-bar loop under the game. Stops with stopMusic(); mute silences it too. */
export function startMusic(bpm = 118): void {
  if (!ctx || musicTimer !== null) return;
  const bass = [110, 110, 147, 131];
  const lead = [440, 523, 587, 523, 659, 587, 523, 494];
  const beat = 60_000 / bpm;
  let step = 0;
  const tick = () => {
    const bar = Math.floor(step / 8) % bass.length;
    if (step % 2 === 0) tone({ freq: bass[bar], ms: beat * 0.9, type: "triangle", vol: 0.05 });
    if (step % 4 === 1) tone({ freq: lead[(step / 2) % lead.length | 0], ms: beat * 0.4, type: "square", vol: 0.018 });
    step++;
  };
  musicTimer = window.setInterval(tick, beat / 2);
}

export function stopMusic(): void {
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
}

// The game's own settings. The agent fills them from the brief and DOSSIER.md; the owner's knobs (speed,
// difficulty) come on top from the admin page. Everything the player sees is drawn in `look` — never in the
// Apiway style: this is a game, it lives in its own world.

export type Platform = "phone" | "desktop";
/** 2D bases run on Phaser; 3D bases on Three.js. Any genre is allowed — these are only starting points. */
export type Genre = "runner" | "puzzle" | "arcade" | "penalty" | "fps" | "rts";
const GENRES_3D: Genre[] = ["fps", "rts"];
export const is3D = (g: Genre): boolean => GENRES_3D.includes(g);

export const GAME = {
  /**
   * The kit's ready base, not yet the person's game. Set to false only when the game of the brief (and the dossier)
   * is built on it — Apiway does not accept «done» while it is true (lib/code-apps/game-check.ts).
   */
  draft: true,
  title: "Browser Game",
  /** Where it is played most. Phone = portrait and touch; desktop = landscape, keyboard and mouse. */
  platform: "phone" as Platform,
  /**
   * Which ready base the game starts from (game/genres/): 2D — runner, puzzle, arcade, penalty (Phaser); 3D — fps,
   * rts (Three.js). A starting point, not a limit: a strategy, a racer, a platformer is written on the engine that fits.
   */
  genre: "runner" as Genre,
  look: {
    background: "#15173a",
    backgroundTop: "#2b2f6b",
    ink: "#ffffff",
    inkMuted: "#b9bde8",
    accent: "#ffcf3d",
    accent2: "#ff4f7b",
    good: "#4fe39a",
    panel: "#232758",
    font: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
    radius: 22,
  },
  /**
   * The highest score a fair player can make per second of play — the server refuses more (anti-cheat).
   * Set it from your scoring: a merge puzzle scores in big jumps, a runner in small steps.
   */
  maxScorePerSecond: 400,
  texts: {
    play: "Play",
    again: "Play again",
    score: "Score",
    best: "Best",
    newBest: "New best!",
    paused: "Paused",
    resume: "Resume",
    menu: "Menu",
    leaderboard: "Leaderboard",
    share: "Share",
    copied: "Link copied",
    nickname: "Your name for the leaderboard",
    save: "Save",
    tapToStart: "Tap to start",
    tapToJump: "Tap to jump",
    install: "Add the game to your Home Screen",
    installIos: "Tap Share, then «Add to Home Screen»",
    installAndroid: "Install",
    playOnPhone: "Play on your phone",
    forDesktop: "This game is made for a computer",
    sendLink: "Copy the link",
    madeWith: "Made with Apiway",
    terms: "Terms",
    privacy: "Privacy",
    age: "For players 13+",
    // 3D base (genres/fps.ts)
    wave: "Wave",
    reloading: "Reloading…",
    headshot: "Headshot",
    noWebgl: "The browser cannot draw 3D: turn on graphics acceleration in its settings (Chrome: Settings → System) and reload the page, or open the game in another browser.",
    radioWho: "COMMAND",
    // 3D strategy base (genres/rts.ts)
    rtsHelp: "Left click / drag — select · Right click — move, attack, mine · A then click — attack-move · S — stop · B — build a barracks (worker) · Q — worker (base) · W / E — soldier / heavy (barracks) · Tab — whole army · Space — home · arrows / screen edges — move the camera · wheel — zoom",
    rtsGoal: "Mine crystals, build an army and destroy the enemy hive and nests.",
    victory: "Victory",
    defeat: "Defeat",
    rtsNotBuilt: "Not built yet",
    rtsTooMany: "Unit limit reached",
    rtsNoCrystals: "Not enough crystals",
    rtsCannotPlace: "Cannot build here",
    rtsReady: "Construction complete",
    rtsNeedWorker: "Send a worker to the site to build it",
    rtsWave: "Wave",
    rtsNothing: "Nothing selected",
    rtsHint: "Drag a box around your units",
    rtsQueue: "Queue",
    rtsBuilding: "Building",
    rtsWorker: "Worker",
    rtsSoldier: "Soldier",
    rtsHeavy: "Heavy",
    rtsAttack: "Attack",
    rtsStop: "Stop",
    rtsBarracks: "Barracks",
    rts_worker: "Worker",
    rts_soldier: "Soldier",
    rts_heavy: "Heavy",
    rts_alien: "Alien",
    rts_brute: "Brute",
    rts_hq: "Base",
    rts_barracks: "Barracks",
    rts_hive: "Hive",
    rts_nest: "Nest",
    sensitivity: "Mouse sensitivity",
    invertY: "Invert mouse Y",
    controlsDesktop: "WASD — move · Mouse — aim · Click — shoot · Right click — aim down sights · R — reload · Q — weapon · Shift — sprint · Space — jump · C — crouch · P — pause",
    controlsTouch: "Left — move · Right — look · ● shoot · ◎ aim · R reload · ⇄ weapon",
  },
};

/** The size a 2D game is drawn at; Phaser scales it to any screen. A 3D game fills the screen. */
export const SIZE = (GAME.platform as Platform) === "phone" ? { w: 720, h: 1280 } : { w: 1280, h: 720 };

/** "#ffcf3d" → 0xffcf3d for Phaser. */
export const hex = (c: string) => parseInt(c.replace("#", ""), 16);

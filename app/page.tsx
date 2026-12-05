import { GameHost } from "@/game/GameHost";

// The game opens at once: no sign-in, no e-mail, no screen before the first tap (the kit's law).
// "Made with Apiway" shows on the game-over screen on the Free plan.
export default function Play() {
  return <GameHost badge={process.env.APIWAY_PAID !== "1"} />;
}

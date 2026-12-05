import { GAME } from "@/game/config";

import { LegalPage, operator } from "../legal";

export default function Privacy() {
  const op = operator();
  return (
    <LegalPage title="Privacy">
      <p>This is what {GAME.title} keeps about you — and nothing more.</p>
      <h2>What we keep</h2>
      <ul>
        <li>A random player id made in your browser, so your best score is yours. It is not linked to your name or e-mail.</li>
        <li>The nickname you choose for the leaderboard, if you choose one.</li>
        <li>Your scores and how long each game lasted.</li>
      </ul>
      <p>We do not ask for your e-mail, we do not use advertising or trackers, and we do not sell anything about you.</p>
      <h2>On your device</h2>
      <p>Your browser keeps your player id, best score, nickname and sound setting, and a copy of the game so it opens without the internet.</p>
      <h2>Delete your data</h2>
      <p>
        Ask {op.name}
        {op.contact ? ` at ${op.contact}` : ""} to delete your data, and say your nickname. Clearing the site&apos;s data in your browser removes what is kept there.
      </p>
    </LegalPage>
  );
}

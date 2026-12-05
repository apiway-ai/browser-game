import { GAME } from "@/game/config";

import { LegalPage, operator } from "../legal";

export default function Terms() {
  const op = operator();
  return (
    <LegalPage title="Terms">
      <p>
        {GAME.title} is run by {op.name}
        {op.contact ? ` (${op.contact})` : ""}. It is hosted on Apiway; Apiway is not the operator of this game.
      </p>
      <h2>Who can play</h2>
      <p>The game is for everyone aged 13 and over. If you are younger, please do not play or leave a nickname. If we learn a player is under 13, we delete their data.</p>
      <h2>Playing fair</h2>
      <p>Scores are checked by the server. Cheating, abusive nicknames or attacks on the game lead to the player being removed from the leaderboard.</p>
      <h2>No money, no stakes</h2>
      <p>The game is free. It has no bets, no gambling and nothing to buy.</p>
      <h2>Changes</h2>
      <p>The game may change or stop at any time. These terms may be updated; the version on this page applies.</p>
    </LegalPage>
  );
}

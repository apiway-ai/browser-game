# The game goes to the stores later — build the first version so that move is cheap

The first version of every game is played by a link: people test it in the browser, and nothing here slows that down.
Later the owner may ask to put the game into the App Store and Google Play. Then the same code is packed into the
phone shell (Capacitor, the Phone kit's `native/`, `STORE.md`, `store-pack`, `store-lint`). Apple refuses games for
reasons that are cheap to avoid now and expensive to fix later. Build the first version by the rules below.

## Rules for the first version (by the link)

1. **The look can be swapped by files.** Colours, fonts and the screens' style live in `game/config.ts` → `look`;
   models, sprites, sounds and the icon live in `public/` under one folder. No colour or asset path is written inside
   game logic. Reason: with a reference the link version is as close to it as possible, but Apple and Google remove a
   game that copies another one (guideline 4.1). For the stores the look is redrawn, and that must mean replacing
   files, not rewriting code.
2. **Every screen size works.** The canvas follows the window, from a 375 px phone to a 1024 px tablet, portrait and
   landscape as `GAME.platform` says. Buttons and the HUD stay inside the safe area (`env(safe-area-inset-*)`).
   Apple tests on iPad too.
3. **The game plays without the network once it is loaded.** Only the scores and the nickname need the server. A lost
   connection never stops a round; scores are sent when the connection is back.
4. **Nothing unfinished is shown.** No «Coming soon», «Locked», «Not available yet» modes or buttons. What is not made
   is not on the screen.
5. **No request for a rating at the start.** Never on the first run or during the first round. Only after a win or
   after a few sessions.
6. **Other players' names are clean.** A nickname visible to other players passes a word filter, and the leaderboard
   has a way to report a name (guideline 1.2).
7. **The game pauses in the background.** On `visibilitychange` the round, the music and the timers stop.
8. **One way out of the game.** Links that leave the game (the «Made with Apiway» line) stand only on the game-over
   screen and are hidden when `APIWAY_PAID` is set.
9. **No money in the first version** (the kit's law). If money comes later, it is only Apple and Google purchases with
   «Restore purchases», never Stripe, never loot boxes.
10. **The legal pages are plain pages.** Privacy, terms and «delete my data» answer without JavaScript.

## What happens at store time (not now)

When the owner asks for the stores, the agent:

1. Packs the game into the Phone kit's native shell and runs `store-lint`.
2. Redraws the look from the reference into the game's own (rule 1), with its own icon.
3. Runs `store-pack`: listing, screenshots for iPhone and iPad, privacy answers, review notes with a short video of a
   round.
4. Checks the rules above again on a real phone.

## In the «done» report

Add one line: what in this version would stop the stores (for example «the look copies the reference — rule 1») —
or «nothing».

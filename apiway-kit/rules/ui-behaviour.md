# UI behaviour — rules every Apiway app follows

These come from real complaints about real screens. Each one is short on purpose; follow all of them.

1. **Pop-ups close on a click outside and on Escape.** Menus, popovers, dialogs, dropdowns — all of
   them. Their own Cancel/Done button is an extra way out, never the only one. Use `useDismiss`
   (the kit's `Dialog`, `Select` and `RowMenu` already do).

2. **No browser dialogs.** Never `alert()`, `confirm()` or `prompt()`. Confirm with
   `ConfirmDialog`; ask for input in a `Dialog`.

3. **A card is editable, deletable and draggable.** Anything drawn as a card (a contact, a task, a
   note) opens in a pop-up (`Dialog`) to be edited, can be deleted from that pop-up, and can be
   dragged to a new place in its list — and the order is saved (a `position` column), not just
   shown.

4. **Things that navigate are real links.** A row, card or button that opens another page is an
   `<a href>` / Next `<Link>`, never a `div` with `onClick={() => router.push(...)}` — otherwise
   right-click, Cmd-click and middle-click stop working.

5. **Events are toasts, state is a mark.** "Saved", "Sent", "Could not save" are toasts (`useToast`)
   that come and go; the layout never grows an error box that stays. A finished step is a small
   green circle with a white check next to its label. An invalid field keeps a red border until it
   is edited.

6. **On/off is a switch.** Enabling or disabling anything is a `Switch`, not a checkbox and not
   "On"/"Off" buttons.

7. **Uploads accept drag-and-drop.** Every file or photo field accepts a dropped file as well as a
   click, and highlights while something is dragged over it.

8. **Never one word alone on a new line.** Short labels (buttons, menu items, chips, column headers)
   get `whitespace-nowrap`; headings and paragraphs get `text-pretty`. If a label still wraps, the
   column is 10–20px too narrow — widen it. Do not cut text with an ellipsis to make it fit.

9. **Selecting several things.** A click on empty space clears the selection; Escape too. Actions
   for the selection live in one bar (count · actions · ✕) that does not push the content around.

10. **It must feel instant.** Show the change the moment the person acts (optimistic update), then
    save. Give every route of the app's own screens a `loading.tsx` — and NONE to a page a visitor opens from
    a link or an ad (a site's pages, a landing): behind a loading screen its first screen stays hidden until
    the whole page arrived, so such a page comes whole in the first answer, its first picture asked for first
    (`fetchPriority="high"`) and nothing on the first screen waiting for a script or an animation.
    A list shows what it had last time while it refreshes —
    never a blank spinner on the way back.
    Moving between the app's own screens (a menu, tabs, a row that opens a page) is a Next `<Link>`, never a
    bare `<a href="/…">`: a bare link reloads the whole document — a white flash, the styles and fonts again,
    every screen from zero (owner, 2026-10-31: «почему когда кликаю по меню страницы плохо грузятся, какие-то
    белые страницы загрузки… чтобы такого никогда не было»). The kit's `AppShell` and `Tabs` already do this; a
    header of your own does it too. The loading screen wears the app's own look — its background, colours and
    language — never a light default inside a dark app. What every screen reads from Apiway (`apiway.*`) is kept
    in memory for a few seconds, so clicking back and forth does not wait for the same answer again.

11. **Write like a person.** Buttons say what happens ("Add contact", not "Submit"). Errors say what
    to do next. The interface speaks the language the person writes to you in.

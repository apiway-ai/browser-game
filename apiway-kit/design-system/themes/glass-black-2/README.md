# Black glass

Dark by nature and monochrome: a black page with a cool silver light behind the work area; cards, the rail,
menus and dialogs are smoked blurred glass with a thin white rim; the ONE bright thing is the solid white
button. Pairs with the website style `glass-black-2`. It is also the dark side of `glass-white-2`.

- **Do** keep it black, white and silver: the primary button, the current rail item and the current segment
  are solid white with black letters; everything else is clear glass.
- **Do** build panels from `card` / `tableWrap` / `Dialog` / the kit's menus — they carry the glass layer
  (cards clear, dialogs and menus nearly solid). The light behind is pinned to the window: never cover it
  with a flat full-screen fill.
- **Don't** add a colour tint, a violet or blue fill, or an opaque grey card. Green, amber and red appear
  only as the thin text and ring of a status.

Headings: Geist 500 (Russian headings fall to Inter 500); text Inter. Buttons are rounded rectangles (8px),
fields 10px, cards 16px. There is no light side: hide the «Dark theme» switch (`APP_THEME_HAS_DARK_SWITCH`).

This is the FIRST version of the look, kept beside the reworked `glass-black`.

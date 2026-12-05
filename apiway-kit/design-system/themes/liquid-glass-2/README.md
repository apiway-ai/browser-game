# Liquid glass

Dark by nature: a near-black violet page with a soft glow behind the work area; cards, the rail, menus and
dialogs are translucent blurred glass with a thin light rim; buttons are small films of violet glass. Pairs
with the website style `liquid-glass-2`.

- **Do** keep a light source behind the glass — the theme's backdrop has it; a full-screen panel of your own
  must not cover it with a flat fill, or the blur shows nothing.
- **Do** build panels from `card` / `tableWrap` / `Dialog` / the kit's menus: they carry the glass layer
  (cards half-clear, dialogs and menus nearly solid so text never sits on noise). Status is a faint tinted pill.
- **Don't** make opaque cards, heavy borders or saturated fills, and never put `backdrop-filter` on a panel
  yourself — it traps every dialog opened inside it. Colour comes from the light behind, not from the panel.

Headings: Geist 500 fading white → grey (Russian headings fall to Inter 500); text Inter. Buttons are rounded
rectangles (8px), fields 10px, cards 16px. Where the browser cannot blur, panels turn nearly solid.
There is no light side: hide the «Dark theme» switch (`APP_THEME_HAS_DARK_SWITCH`).

This is the FIRST version of the look, kept beside the reworked `liquid-glass`.

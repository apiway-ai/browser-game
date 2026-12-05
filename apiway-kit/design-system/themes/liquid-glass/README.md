# Liquid glass

Dark by nature: a near-black blue page with drops of azure and cyan light behind the work area; cards, the
rail, menus and dialogs are translucent blurred glass with a thin light rim; buttons are films of blue glass. Pairs with the website style `liquid-glass`.

- **Do** keep the light behind the glass — it is pinned to the window; a full-screen panel of your own must not cover it with a flat fill.
- **Do** build panels from `card` / `tableWrap` / `Dialog` / the kit's menus: they carry the glass layer (cards half-clear, dialogs and menus nearly solid). Status is a faint tinted tag.
- **Don't** make opaque cards, heavy borders or saturated fills, and never put `backdrop-filter` on a panel yourself — it traps every dialog opened inside it.

Headings: Wix Madefor Display 600, −0.03em; text Inter (both have Cyrillic). Buttons and fields 12px, cards 24px, status tags 8px.
Where the browser cannot blur, panels turn nearly solid. There is no light side: hide the «Dark theme» switch.

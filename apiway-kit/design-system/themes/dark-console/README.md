# Dark console

Dark by nature: a cool near-black page (`#111317`), slightly lighter cards split by hairlines, no shadows, a
lime button with a dark label, lime for marks, monospace for data, labels and buttons. Pairs with the website style `dark-console`.

- **Do** build depth from the two dark steps and 1px lines; status is a tinted pill with a thin ring.
- **Do** set data — ids, emails, keys, routes — in monospace: add the class `app-data`. Buttons, table headers and status are mono already.
- **Don't** spend lime on decoration (it is the primary button, the current tab's line, a switch that is on, the current rail item) and don't add shadows or gradients.

Headings: Golos Text 600, −0.02em; text Inter; data JetBrains Mono (all have Cyrillic). Buttons and fields 6px, cards 8px.
There is no light side: hide the «Dark theme» switch (`APP_THEME_HAS_DARK_SWITCH`).

# Dark console

Dark by nature: three steps of grey (page `#171717`, card `#1c1c1c`, control `#242424`) split by hairlines, no
shadows, a deep-green button with a thin green edge, mint for links and marks, monospace for data. Pairs with
the website style `dark-console-2`.

- **Do** build depth from the three greys and 1px lines; status is a tinted pill (dark fill, bright text, thin
  ring), never a solid bright block.
- **Do** set data — ids, emails, addresses, keys, routes — in monospace: add the class `app-data`.
- **Don't** spend green on decoration (it is the primary button, the current tab's line, a switch that is on,
  the admin bar) and don't put shadows or gradients on panels.

Headings: Manrope 600, no tight tracking, no capitals. Buttons are rounded rectangles (9px); pills are only
tabs and status. The back office wears a deep-green bar and rail — the cabinet has neither.
There is no light side: hide the «Dark theme» switch (`APP_THEME_HAS_DARK_SWITCH`).

This is the FIRST version of the look, kept beside the reworked `dark-console`.

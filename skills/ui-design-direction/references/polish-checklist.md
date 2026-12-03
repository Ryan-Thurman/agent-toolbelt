# Polish checklist

Read this file in step 6 when the UI feels off or the user asks for polish.
Each item is a small detail. Fix the ones that the UI actually gets wrong. Omit the ones that you checked and left alone.
Some items are also in the `vercel-web-interface-guidelines` rule list, which reviews UI code. Keep the two lists aligned when you change an item.

## Shape and depth

- **Nested radius.** For rounded shapes that sit inside each other, use outer radius = inner radius + padding.
  When the padding is large, treat the two layers as separate surfaces.
- **Optical alignment.** Icons with a lopsided shape, such as a play arrow, look off when they are exactly centered.
  Fix the icon file if you can. Otherwise move it by a pixel or two.
- **Borders and shadows.** Use a border to separate and to show focus. Use a soft layered shadow for depth on a card, a menu, or a popover.
  Keep shadows transparent so that they work on any background.
- **Image edges.** Add a faint inset outline in neutral black or white to an image whose edge blends into the surface.
  Do not tint it with the brand color.

## Text

- Use `text-wrap: balance` on headings and short titles. Use `text-wrap: pretty` on short body text and captions.
  Skip both on long prose, code, and preformatted text.
- Use `font-variant-numeric: tabular-nums` for counters, timers, prices, and tables, so that digits do not shift.
- Check that long labels wrap or shrink. They must not overflow or overlap a neighbor.
- On macOS web apps, set antialiased font smoothing on the root when the project does not.

## Motion

- Use CSS transitions for state changes. They can change direction when the user changes intent. Use keyframes only for one-time entrances and loading sequences.
- Enter with a short fade and a small upward move. Exit faster and quieter than enter, about 150 ms.
- Give pressable controls a small press scale such as `0.96`. Provide a way to turn it off when it distracts.
- Cross-fade an icon swap. Do not toggle it instantly.
- Never use `transition: all`. List the properties that change.
- Use `will-change` only to fix a first-frame stutter, and only on `transform`, `opacity`, or `filter`. Never use `will-change: all`.
- Respect `prefers-reduced-motion`.

## Hit areas

- Make each control at least 40x40 px, and 44x44 px when the layout allows.
  This is a polish target. It is above the accessibility minimum in `accessibility-checks.md`.
- When the visible icon is smaller, grow the hit area with padding or a pseudo-element.
  Do not let two grown hit areas overlap.

## Review table

Report each change as a row:

| Principle | Before | After |
| --- | --- | --- |
| Nested radius | Same radius on parent and child | Parent radius includes the padding |
| Tabular numbers | Counter shifts as digits change | Counter uses `tabular-nums` |
| Transition scope | `transition: all` | Named properties |

Add the file and property when the snippet does not show them.

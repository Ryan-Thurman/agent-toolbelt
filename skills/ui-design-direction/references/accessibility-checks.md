# Accessibility checks

Read this file in step 5. The checks follow WCAG 2.2 Level AA for web UI.
The repository's accessibility policy wins when it is stricter.
Run the checks on the rendered UI. Source reading finds causes. It cannot show that the checks pass.

## Checks

| Area | Check |
| --- | --- |
| Structure | Use a native element before a custom role. A clickable `div` or `span` needs a role, a name, and key support. Prefer a `button` or a link. |
| Names | Each control has a name. An icon-only button has a text label. Decorative icons are hidden from assistive technology. |
| Alt text | Meaningful images have text that says what they show. Do not start it with "image of". |
| Contrast | Text has a 4.5:1 ratio. Large text and UI parts have 3:1. |
| Color | Color is never the only signal. An error needs text or an icon as well as a red border. |
| Keyboard | Every control is reachable and usable by keyboard. Tab order follows the visual order. |
| Focus | Focus is visible and has strong contrast. A sticky header or banner does not hide it. |
| Dialogs and menus | A dialog keeps focus inside while open. `Escape` or a close button leaves it. Focus goes back to the trigger on close. |
| Target size | Web controls are at least 24x24 CSS px. Native controls are at least 44x44 pt. |
| Dragging | A drag action has a single-pointer alternative. |
| Forms | Each field has a visible label. Errors say what is wrong and how to fix it. Do not ask for the same data twice in one flow. |
| Status | A status change that is not focused, such as a save result, uses a live region and stays visible. |
| Reflow | Content works at 400% zoom and with larger text, without loss of function or a two-way scroll. |
| Motion | Reduced-motion users get no large movement or auto-playing animation. |

## Native apps

Apply the same checks with the platform's names: an accessibility label and hint on iOS,
a content description and semantics on Android. Test with the platform screen reader.

## Limits

- A scanner finds only part of the problems. Use it as a first pass.
- A screen-reader pass that you did not run is `untested`.
- Report the checks that you ran and the ones that you did not.

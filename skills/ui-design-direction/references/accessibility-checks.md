# Accessibility checks

Read this file in step 5. Use these checks as a first pass for web UI.
For a conformance claim, evaluate the applicable criteria in [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/).
The repository's accessibility policy wins when it is stricter.
Run the checks on the rendered UI. Source reading finds causes. It cannot show that the checks pass.

## Checks

| Area | Check |
| --- | --- |
| Structure | Use a native element before a custom role. A clickable `div` or `span` needs a role, a name, and key support. Prefer a `button` or a link. |
| Names | Each control has a name. An icon-only button has a text label. Decorative icons are hidden from assistive technology. |
| Alt text | Meaningful images have text that says what they show. Do not start it with "image of". |
| Contrast | Apply [text contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) and [non-text contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast) to the applicable content. |
| Color | Color is never the only signal. An error needs text or an icon as well as a red border. |
| Keyboard | Every control is reachable and usable by keyboard. Tab order follows the visual order. |
| Focus | Focus is visible and has strong contrast. A sticky header or banner does not hide it. |
| Dialogs and menus | Keep focus inside an open modal dialog. Follow the [modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) for closing it and restoring focus. |
| Target size | On the web, check the 24 by 24 CSS pixel minimum and its [target-size exceptions](https://www.w3.org/TR/WCAG22/#target-size-minimum). For native controls, use the platform's target size. |
| Dragging | A drag action has a single-pointer alternative. |
| Forms | Each field has a visible label. Errors say what is wrong and how to fix it. Do not ask for the same data twice in one flow. |
| Status | A status change that is not focused, such as a save result, uses a live region and stays visible. |
| Reflow | Check content at 400% zoom from a 1280 CSS pixel viewport. Preserve content and function without two-way scrolling, except for content that [needs a two-dimensional layout](https://www.w3.org/TR/WCAG22/#reflow). |
| Motion | Reduced-motion users get no large movement or auto-playing animation. |

## Native apps

Apply the same checks with the platform's names: an accessibility label and hint on iOS,
a content description and semantics on Android. Test with the platform screen reader.

## Limits

- A scanner finds only part of the problems. Use it as a first pass.
- A screen-reader pass that you did not run is `untested`.
- Report the checks that you ran and the ones that you did not.

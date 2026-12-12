# Web accessibility review

Review for [uselupa/lupa#38](https://github.com/uselupa/lupa/issues/38).

## Findings and changes

| Finding | Change |
| --- | --- |
| Home and all-watch titles responded only to clicks. Class watch rows were focusable generic containers with Enter-only handlers. | Give each watch a native button, separate from Stop/Remove. Enter and Space activate it. |
| Selecting source lines required a mouse. | Each line number is a named button with pressed state. Enter/Space selects a line; Up/Down moves between line numbers; Shift+Up/Down extends or shrinks a block. The watch form follows the selected lines in reading order. Mouse selection remains available. |
| Request rows had no control role and did not support Space. | Use native buttons for request rows. |
| Redrawing live data removed the focused control. | Restore focus to the matching control after page/list redraws, with a content or dialog fallback if it disappears. Move focus to main content after navigation and to Name after sign-out. |
| The drawer left focus behind it and allowed keyboard access to obscured content. | Label it as a modal dialog, focus Close when opened, make background content inert, wrap Tab/Shift+Tab, close on Escape, and restore the opener. |
| Focus outlines were removed on search results and request rows; custom controls had no shared focus rule. | Give all focused controls a gold outline inside their bounds so scroll containers do not clip it. Honor forced colors and reduced motion. |
| Input borders were below 3:1 against the panel colors. Dimmed request source was difficult to read. | Raise the shared border color to #96759F (at least 3.87:1 against the three panel backgrounds), remove placeholder transparency, and show unexecuted request source with opaque muted text. Muted text has at least 7.14:1 against the panel colors. |
| Generic buttons used aria-selected without tab roles and behavior. | Use aria-pressed for the existing button groups. |
| Log search had only a placeholder. Object disclosures did not expose expanded state. | Name log search; update aria-expanded for individual, filtered, and bulk object disclosure changes and inline value chips. |
| Signed-in content had no main landmark or skip link. Search results had no named region. | Add a main landmark, a keyboard-visible skip link, a named results region, ArrowDown into results, and Escape back to the input. Update the document title on navigation. |

## Validation

Run `npm ci`, `npx playwright install --with-deps chromium`, then `npm run test:web`.
The browser tests serve the actual bundled HTML, CSS, and JavaScript with deterministic API fixtures;
they do not require a Java server. CI runs these alongside the existing Maven verification job.
An installed browser can be selected with `PLAYWRIGHT_CHANNEL` (for example, `msedge`).

Seven browser tests cover sign-in/home, keyboard watch navigation, single and block line selection,
focus restoration, drawer containment and dismissal, all watches, administrator masking/people settings,
request list/detail/log search, class search results, connection options, and object disclosures.
The covered screens are checked with axe-core's WCAG A/AA and WCAG 2.1 AA rules, including text contrast,
accessible names, and ARIA validity. Keyboard tests exercise Enter, Space, Tab, Shift+Tab, Escape,
ArrowDown, and Shift+ArrowDown. Shared border/text ratios were also calculated using WCAG relative luminance.

These checks do not establish complete WCAG conformance. A listening review with NVDA/Firefox or
VoiceOver/Safari, and checks of zoom/reflow and additional captured-data states, still need a human
reviewer. The automated review verifies screen-reader semantics, not spoken output. Disabled controls
are intentionally unavailable, and destructive server actions are not performed against a live application.

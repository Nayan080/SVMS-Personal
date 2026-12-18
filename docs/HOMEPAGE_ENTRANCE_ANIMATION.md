# Homepage entrance animation

The branded introduction runs on a fresh homepage document. The root bootstrap
checks the path, hash and motion preference before adding the idle cover. The
server-rendered homepage and root layout remain Server Components. The homepage
mount loads Motion and the intro sequence only after the eligibility check.
Client-side navigation, theme changes, and other site interactions do not arm
the bootstrap. Restored or anchored pages that are already scrolled bypass it.

## Lifecycle and timing

| Stage | Start | Behavior |
| --- | --- | --- |
| Idle | Before hydration | Apply a theme-matched cover while the eligible client chunk loads. The cover expires after 5 seconds if the sequence cannot start. |
| Drawing | 0 ms | Draw the existing SVG mark over 1,300 ms with ease-in-out; reveal the live Inter wordmark outline from 200 ms over 1,100 ms. |
| Fill | 1,150 ms | Fade in the original logo colors over 450 ms. A single radial glow expands behind the mark and dims into the handoff. |
| Gliding | 2,050 ms | Measure the existing responsive header logo and move its visual copy to that box with a shared Motion layout ID. Fade the cover over 600 ms. |
| Navigation | 2,300 ms | Reveal the desktop links and control group over 600 ms with a 24 px horizontal offset and temporary blur. |
| Revealing | 2,390 ms | Reveal the existing heading and hero groups over 700 ms. Word offsets increment by 70 ms and group offsets by 90 ms. |
| Complete | 3,670 ms | Remove the temporary overlay and restore the actual header mark and normal scrolling. The active fallback is 4,500 ms. |

The transition curve is cubic-bezier(0.23, 1, 0.32, 1). The shared spring uses
stiffness 150, damping 24, and mass 0.9. The browser measures the final logo box
when gliding begins. The header reserves this space throughout the sequence.

Adjust timings, offsets, easing and spring constants in
`src/components/animation/entranceConfig.ts`. If the hero start, duration or
stagger changes, keep completion later than the last reveal and keep the active
fallback later than completion. Update visual expectations in the browser tests
if the sequence changes substantially.

## Accessibility and integration

The temporary native modal scopes keyboard focus. Skip introduction and Escape
close it and focus the existing heading. Decorative layers are hidden from
assistive technology. The split heading retains its original accessible name.
The dialog closes and scroll locking is released on completion, dismissal,
meaningful viewport resize, reduced-motion change, navigation and unmount.
Reduced-motion visitors and clients with scripts disabled see the regular
server-rendered page immediately.

The entrance owns only the first-view word and hero stagger. It supersedes the
old hero split-rise and gradient-entry rules. The existing MotionController
continues to manage below-the-fold reveals and pointer effects. The intro does
not unmount the chat, alter its stacking styles, or change the simulator or
lead handling code.

## Files and dependency

- `src/components/animation/` contains the gate, Motion sequence, configuration
  and scoped styles.
- `src/app/layout.tsx`, `src/app/page.tsx`, and `src/app/globals.css` wire the
  bootstrap and existing hero markup.
- `src/components/Header.tsx` provides the responsive landing box and navigation
  reveal targets. `src/components/Logo.tsx` shares the original mark and typeset
  wordmark with the intro.
- `tests/browser/homepage-entrance.spec.mjs` covers the sequence and public-site
  smoke flows. `playwright.config.mjs` can run against the compiled site.
  `package.json` and `package-lock.json` pin Motion 15.0.3.
  [Motion for React installation](https://motion.dev/docs/react-installation)

## Verification and limits

Run `npm run lint`, `npm run type-check`, `npm test`, and `npm run build`.
Set `PLAYWRIGHT_USE_BUILD=true` when running `npm run test:browser` against
the compiled site. Browser verification uses
Chromium and synthetic fixtures at widths 1440, 1024, 768, 390 and 320 px.
The production build, lint, TypeScript, all 21 Node regressions and all 16
Chromium tests passed. The browser checks verified that the header logo landed
within one pixel of its settled position at every tested width. Manual
navigation and theme checks confirmed that interrupting the intro, returning
through a client-side link, and switching themes did not replay it.

The desktop recording settled in about 3.7 seconds after initialization. Motion
is loaded only for eligible visits. The logo landing reads one DOM rectangle
and the reveal animates opacity and transforms with short-lived blur. There are
no intro media downloads or animation loops.

The live wordmark has no official vector outlines in the repository, so its
outline is revealed with a clip instead of SVG stroke drawing. A viewport
resize during playback dismisses the intro to keep positioning and controls
usable. The 3.67-second timeline starts when the animation is initialized.
Cold script loading and background-tab timer throttling affect wall-clock
timing. Device lab and cross-engine performance were outside this phase.

The current public Animate UI landing page and the earlier implementation were
reviewed for motion behavior. [Archived reference intro](https://github.com/animate-ui/animate-ui/blob/6e254e399c14526c1962cd76a5162e9db782a195/apps/v2/components/home/intro.tsx)

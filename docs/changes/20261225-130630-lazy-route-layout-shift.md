Date: 2026-12-25 13:06:30

# Layout shift on the lazy routes

Issue #487. `/projects`, `/projects/highschool` and `/aardeyamz` had a cumulative layout shift of 0.6-1.0.

The router started without waiting for the route's lazy chunk. Hydration therefore found an empty `router-outlet`,
dropped the prerendered page content, and the footer jumped up and back once the chunk arrived.

`withEnabledBlockingInitialNavigation()` in `app.config.ts` makes the bootstrap wait for the first navigation, chunk
included. The prerendered page stays on screen meanwhile. Measured with Playwright (4x CPU slowdown, slow network, mobile
and desktop widths), those routes went from 0.61-1.01 to 0.02 or less.

`cumulative-layout-shift` is now an error in `lighthouserc.js`.

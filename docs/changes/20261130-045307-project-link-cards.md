Date: 2026-11-30 04:53:07

# Active Projects And Previous Versions On /projects

## What changed

- New `ProjectLinksComponent` (`components/home/project-links/`): a numbered
  subsection holding a grid of external link cards (icon, title, description,
  domain), each lifting on hover and showing the shared link-preview card.
- `/projects` now reads: **5.1 Active Projects** (public repositories being
  worked on), **5.2 College Projects**, the high school link (**5.3**), then
  **5.4 Previous Versions** (the v2 and v1 sites).
- Content is in `config.json` under `projects.active` and
  `projects.previousVersions`.
- The report-only CSP's `frame-src` allows `v1` and `v2.yannislam.org`, whose
  hover cards show a live preview. GitHub refuses framing, so those cards show
  the icon, title and domain only.

The v1 and v2 cards link to the live sites only: their repositories are private.

## Verification

`npm test -- --no-watch`, `npm run test:scripts`, `npm run build` and
`npm run test:e2e` (Chromium and mobile) pass; screenshots checked in light,
dark and mobile layouts.

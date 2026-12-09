Date: 2026-11-30 04:53:07

# Active Projects And Previous Versions On /projects

## What changed

- New `ProjectLinksComponent` (`components/home/project-links/`): a numbered
  subsection holding a grid of external link cards (icon, title, description,
  domain), each lifting on hover and showing the shared link-preview card.
- `/projects` now reads: **5.1 Active Projects** (public repositories being
  worked on), **5.2 College Projects**, the high school link (**5.3**), then
  **5.4 Previous Versions of This Site** (the v2 and v1
  sites).
- Content is in `config.json` under `projects.active` and
  `projects.previousVersions`.

The v1 and v2 cards link to the live sites only: their repositories are private.

## Verification

`npm test -- --no-watch`, `npm run test:scripts`, `npm run build` and
`npm run test:e2e` (Chromium and mobile) pass; screenshots checked in light,
dark and mobile layouts.

## Fixed: hover previews showed no picture

GitHub refuses framing, and the live iframe for v1 and v2 did not appear on the
deployed preview (most likely because a load faster than `MIN_REAL_LOAD_MS`
counts as blocked).
Each card now has a bundled screenshot (`projects.*.list[].image`, in
`src/assets/images/previews/`), which `LinkPreviewService` shows instead of
trying an iframe. The CSP `frame-src` is back to `'none'`.

The screenshots are 1120x700 pages captured with Playwright at
`deviceScaleFactor: 0.5` (560x350 JPEG), dark color scheme, on 2026-11-30:
the two GitHub repository pages, yannislam.org for the v3 card, and the live v1
and v2 sites. They do not refresh by themselves.

The v3 card also carries a "This website" badge.

## Added: Lam Yan Lik (2026-11-30 20:45:42)

[lam-yan-lik](https://github.com/AardeYamz/lam-yan-lik) is going public, so it has a card in 5.1 Active Projects, with a
screenshot of the live site taken the same way as the others. Merge only after the repository is public: until then the
card links to a 404.

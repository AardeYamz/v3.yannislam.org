Date: 2026-12-11 04:29:28

# Self-host the organization logos, fetched at build time

## Problem

`src/assets/config.json` hotlinked eleven organization logos from eight
domains: `cdn.voya.com`, `www.umass.edu`, `pbs.twimg.com` (twice),
`graph.facebook.com`, `corporate.homedepot.com`, `www.thayer.org`,
`epicmovement.com` and `images.squarespace-cdn.com` (three times). Each of
them is another host the browser must resolve and open a connection to, for
an image the page cannot work without. They can also break without warning:
a hotlink can start returning 403 on a referrer, move behind a redirect, or
change at the source. `LogoFallbackDirective` hid the breakage, but only
after the visitor saw a placeholder.

## Change

- **`scripts/fetch-logos.js`** (new) downloads every logo in its `SOURCES`
  map, checks the SHA-256 pinned in `logos.json`, and writes it to git-ignored
  `src/generated/org-logos/`. It runs from the `prestart`, `prebuild`,
  `prewatch`, `pretest` and `pretest:e2e` hooks, next to `fetch-theme.js`, so
  a local build and a CI or Vercel build all fetch the logos themselves and
  none of them is committed. `node scripts/fetch-logos.js --bump` downloads
  every logo again and rewrites `logos.json` with the new hashes.
- **`logos.json`** (new) pins one `sha256` per `logoKey`. A logo that changed
  at the source fails the build instead of swapping the picture silently;
  re-pinning is then a deliberate commit to `logos.json`.
- **`SOURCES` in `scripts/fetch-logos.js`** holds the one URL and file name
  per `logoKey`. The URL is a literal in the code: the first version of this
  change read the URL from `logos.json`, and CodeQL failed the PR with
  `js/request-forgery` ("the URL of this request depends on a user-provided
  value") because file content reached `fetch()`. A literal cannot be
  redirected to a host of someone else's choosing, so the pin now holds only
  hashes, and the code holds only literals. `file` carries the real format
  because a source does not always serve the format its URL names: Squarespace
  answers a `.png` URL with WebP, so those three files are `craigs-doors.webp`,
  `fbc-amherst.webp` and `arise-youth.webp`.
- **`src/assets/config.json`** — the eleven `logos[*].src` values are now
  `assets/images/org-logos/<file>`. `cbcgb` keeps its `data:,` value, which
  forces the generated placeholder.
- **`angular.json`** serves `src/generated/org-logos` at
  `assets/images/org-logos/`, next to the theme logos.
- **`package.json`** runs the fetch in the five `pre*` hooks.
- **Tests:** `scripts/fetch-logos.test.js` covers fetch, cache hit, single
  refetch, hash mismatch, HTTP error and an unsafe file name, and fails if
  `config.json` ever hotlinks a logo again or if `logos.json` and
  `config.json` disagree on a file. `site-config.service.spec.ts` expects the
  local path. `e2e/assets.spec.ts` now downloads every config image, logos
  included, since none is remote any more.

## Cost and risk

The ten remaining logos total about 1.7 MB, and only the ones a route shows
are requested: the work and volunteering lists are lazy. The build now needs
network access to those eight hosts. A host that is down fails the build
(never a deploy with a missing logo), which is the same trade `fetch-theme.js`
already makes for the theme files.

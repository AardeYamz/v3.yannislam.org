# CLAUDE.md

Guidance for Claude Code (claude.ai/code) and anyone else changing this repo.
[`README.md`](README.md) is the overview and [`wiki/`](wiki/) summarises the
stack, architecture, `config.json`, tests and CI; this file keeps the rules and
the things that are easy to get wrong.

## Commands

```bash
npm install
npm start                    # dev server at http://localhost:4200
npm run build                # prerender every route + postbuild env substitution
npm test                     # Vitest, watch mode
npm test -- --no-watch   # single run, as CI does
ng test --include='**/component-name.component.spec.ts'
npm run test:e2e             # Playwright
npm run test:perf            # Lighthouse CI
```

Verify a change with `npm test`, `npm run build` and `npm run test:e2e`.

## The app in brief

An Angular 22 portfolio site: standalone components, signals, zoneless change
detection, prerendered to static HTML (`@angular/ssr`) and served by Vercel,
with Cloudflare in front for DNS and email.

- **Bootstrap:** `src/main.ts` → `bootstrapApplication(AppComponent, appConfig)`;
  providers in `src/app/app.config.ts` (server: `app.config.server.ts`).
- **Routes:** `src/app/app.routes.ts` (`''` eager; `projects`,
  `projects/highschool`, `aardeyamz` lazy via `loadComponent`; `**` redirects
  to `/`). `src/app/app.routes.server.ts` lists the same paths for
  prerendering; keep the two in step.
- **Content:** all page copy is in `src/assets/config.json` (English) and its
  Simplified Chinese twin `config.zh.json`, read only through
  `SiteConfigService` and typed by `site-config.model.ts`. Change both files
  together; a unit test checks they have the same shape. `LanguageService`
  picks the language (saved choice, then a `zh.*` hostname, then the browser's
  languages and time zone via `detectLanguage`, else English).
- **Services:** `SiteConfigService`, `ThemeService` (`default`/`light`/`dark`
  as signals, `localStorage`, `[data-theme]` on `<html>`), `AnalyticsService`
  (custom `gtag()` events only; GA4 enhanced measurement tracks page views),
  `ResumeService`.
- **Directives:** `AosDirective` (scroll reveal), `LogoFallbackDirective`
  (placeholder logo from the organization's name), `link-preview` (hover
  previews).
- **Icons:** inline SVGs in `src/app/icons/icon-registry.ts`, keyed by Font
  Awesome names (`fa-linkedin`) and rendered by `<app-icon>`. Font Awesome
  itself is not a dependency; add a glyph to the registry to use a new icon.

## Rules

### Content and components

- Never import `config.json` in a component; inject `SiteConfigService`.
  Its properties follow the language signal, so read them through getters in
  components rather than copying them into fields. No user-visible text in
  templates: put it in the `ui` block of `config.json` and `config.zh.json`.
- An image in `config.json` carries its file's pixel size (`width`/`height` on a
  logo, `image_width`/`image_height` on a project), which holds its space while
  it loads. `e2e/assets.spec.ts` checks the numbers against the files.
- `config.json` has no runtime validation. Keep new entries in the same shape
  as their neighbours and update `site-config.model.ts` with any new field.
- Components follow the Angular trio (`.ts` / `.html` / `.scss`, plus
  `.spec.ts`) under `src/app/components/{general,home,other}/`.
- To add a home section: create the component under `components/home/`, add
  its data to `config.json`, read it through `SiteConfigService`, add it to
  `HomeComponent`'s template, optionally reveal it with `appAos`.
- A new route goes in both `app.routes.ts` and `app.routes.server.ts`.

### SSR, zoneless and hydration

- Every route is prerendered. Keep browser APIs (`window`, `document`,
  `IntersectionObserver`, `Image`, `matchMedia`) behind `isPlatformBrowser`.
- With zoneless change detection, state written outside a template event
  (scroll listeners, observers, rAF, third-party callbacks) must be a signal
  or be followed by `markForCheck()`.
- Read the comments in `app.component.ts`, `loading-screen.component.ts` and
  `utils/hydration.ts` before touching the loading screen or `headerReady`.
  They record bugs that were fixed once already.
- The long comments in the code explain why it works the way it does. Keep
  them, and update them when you change the behavior they describe.

### Styling

- Color tokens and the logos are not in this repo: they come from the shared
  theme project (https://github.com/AardeYamz/yl-theme). `scripts/fetch-theme.js`
  (run by the pre* hooks) downloads `yl-tokens.css` and the eleven
  `logo-<variant>.svg` from https://theme.yannislam.org at the version pinned in
  `theme.json`, checks each SHA-256, and writes `src/generated/yl-tokens.css` and
  `src/generated/logos/<variant>.svg` (git-ignored). `angular.json` loads the
  tokens as a stylesheet and serves the logos at `assets/images/logos/`, so the
  components keep using those paths. The logos are generated in yl-theme from
  one template and a palette (`logos/logo.svg.tmpl`, `logos/variants.json`):
  to change a logo or add a color, change it there, never here. The same download includes `logo-geometry.json` (the mark's polygons, as drawn and
  inset for strokes, plus the stroke width), which `src/generated/` also holds and the loading screen and the
  banner mark (`logo-loop`) import and draw from: never copy polygon coordinates into a component. It also includes `favicon.svg`, `favicon.ico` and
  `apple-touch-icon.png`, plus `favicon-black` and `favicon-white` (`.svg`/`.ico`) for the light and dark modes, and the web app manifest's `icon-192.png`, `icon-512.png` and `icon-maskable-512.png`, written to `src/generated/favicons/` and served from the site root (`index.html` links
  the default ones; `ThemeService` swaps the two `rel="icon"` hrefs when the mode changes): there is no `src/favicon.ico` any more, so never add one. The tokens file
  holds the Material Design 3 `--md-sys-color-*` roles and the theme's own two
  colours (`--yl-color-emphasis`, `--yl-color-name-gradient`), set per mode under `:root[data-theme="light"]` and
  `:root[data-theme="dark"]` (the default mode is the base `:root`). Reference
  them with `var(...)` (in SCSS, through the `$Primary`, `$Surface`… aliases in
  `src/variables.scss`) so every theme works. Use only the role names: the
  `--color-*` palette names and the roles nothing used (`background`,
  `secondary-container`, `inverse-*`, `scrim`…) are deprecated in the theme and
  will be removed, and `variables.scss` no longer has aliases for them. The one
  `--color-*` left, `--color-card-overlay`, is v3's own and is set in
  `src/styles.scss`. To change a token, change it in
  yl-theme (CI there cuts a new timestamped version), then here run
  `node scripts/fetch-theme.js --bump`, rebuild, and commit `theme.json`.
  `ThemeService`'s `NAVY_BY_MODE` / `ORANGE_BY_MODE` mirror two tokens as
  literals; a unit test fails if a bump moves them.
- Width media queries go through the `up`, `down` and `between` mixins in
  `src/variables.scss`, which take a name from its `$Breakpoints` map. The
  easing curves (`$EasingSite`, `$EasingAccelerate`) and the small accent line
  in the code font (`mono-eyebrow`) are there too. Write no vendor prefixes:
  Autoprefixer adds the ones the supported browsers need.
- `src/styles.scss` holds global styles, `src/bootstrap-custom.scss` the
  Bootstrap overrides, `src/fonts.scss` the `@font-face` rules. Component
  styles stay in the component's SCSS.

### Build hooks

- `scripts/fetch-logos.js` runs before `start`, `build`, `watch`, `test` and
  e2e, next to `fetch-theme.js`. It downloads the organization logos that the
  `logos` map in `config.json` shows from the sites that publish them, checks
  each SHA-256 against `logos.json`, and writes them to git-ignored
  (the source URLs are literals in that script's `SOURCES` map, never a value
  read from a file, so nothing outside the code decides what is requested)
  `src/generated/org-logos/`, which `angular.json` serves at
  `assets/images/org-logos/`. Nothing is hotlinked, so the page opens no
  connection to a school or company CDN for an image. A logo that changed at
  the source never swaps silently: the build takes the pinned bytes from
  `yannislam.org` and warns, and fails only if that copy does not match either
  (a new logo is not live yet). A source that fails (an error status or no connection) is retried twice, after 1 s and 3 s, before the live copy is tried; a source that serves different bytes is not retried. Logos are copyrighted: never commit them. Run
  `node scripts/fetch-logos.js --bump` to pin the new bytes and commit
  `logos.json`.
- `scripts/inject-env.js` runs after `build` and swaps the inert
  `G-XXXXXXXXXX` that `src/index.html` carries for the deployment's GA4
  measurement ID, in every built HTML file. On Vercel (`VERCEL=1`) a missing or
  malformed ID fails the build, because previews and production are both
  public. Elsewhere it leaves the inert ID in place and warns.
  `ALLOW_MISSING_ANALYTICS=1` lets a fork opt out. **Never put a real
  measurement ID in `src/index.html`, or use one as a fallback.**
- Nothing else substitutes the ID: `ng serve` serves `src/index.html` as
  written, inert ID included, so the dev server loads gtag against a property
  that does not exist and reports nothing. There is no second index file to
  generate, so bare `ng serve` works as well as `npm start`.

### Security headers

`vercel.json` sets the response headers, including an enforced
`Content-Security-Policy`. A new third-party script, image host or connection
must be added to that policy, or the browser blocks it. Inline scripts are
blocked: put code in a file. The one `sha256-` in `script-src` is the stylesheet
swap Angular writes into each prerendered page; if an Angular update changes it,
`e2e/csp.spec.ts` fails and the hash must be updated. Accepted ZAP alerts are
listed, with reasons, in `.zap/rules.tsv`.

### Caching

`vercel.json` serves `/assets/(fonts|images)/*` as
`public, max-age=31536000, immutable`, so a changed file under an existing
name is not picked up for a year. Fonts and images are therefore only ever
added under a new name. The resume is not served from here: it lives in
[yl-resume](https://github.com/AardeYamz/yl-resume) at
`https://resume.yannislam.org/resume.pdf`, which has its own caching.

## Documentation

Docs live under `docs/`; [`docs/README.md`](docs/README.md) indexes them.

- **`docs/changes/`**: write-ups of work already done. Skim the ones for an
  area before changing it, and add one for any substantial change.
- **`wiki/`**: the pages of the GitHub wiki, summarising `README.md`, this file
  and `docs/`. Edit them here, not in the wiki: `.github/workflows/wiki-sync.yml`
  publishes the folder to the wiki when it changes on `main` (anything only in the
  wiki is deleted). When you change `README.md` or this file, update the
  matching page in the same PR.
- **`docs/reviews/`**: point-in-time reviews of PRs (`pr-<number>-<slug>.md`).
- Open work, audit findings and security reviews live as GitHub issues on the
  project board, not as files in the repo.

When a change affects commands, architecture or conventions, update
`README.md` and this file in the same PR.

### Naming rule for `docs/changes/`

Each file is named `YYYYMMDD-HHMMSS-kebab-case-title.md` and starts with a
matching `Date:` header:

```
Date: 2026-08-11 01:39:39

# Title Of The Document
...
```

- The timestamp is when the file is finalized (UTC), not when the work
  started. Run `date -u "+%Y-%m-%d %H:%M:%S"` and `date -u "+%Y%m%d-%H%M%S"`
  once and use them for the header and the filename so they match.
- If another file already has that `YYYYMMDD-HHMMSS`, append `-1`, `-2`, …
  to the new file's slug, in order.
- Filenames are stable once committed. A follow-up to the same work is a new
  section appended to the existing file (see the "Fixed: …" sections of
  `20260811-013939-ssr-prerendering.md`), not a rename.
- The rule applies only to `docs/changes/`.

## Diagrams are linted

Every ``mermaid block in a tracked `*.md` file must parse, and every `.d2` file and ``d2 block must compile. The linters live in the public `AardeYamz/infra-workflows` repo (`mermaid-lint/`, `d2-lint/`), and `.github/workflows/diagram-lint.yml` calls its shared `diagram-lint.yml` workflow on any Markdown or `.d2` change. After editing a diagram, run them from this repo before committing (they expect `workflows` cloned next to this repo):

```
npm ci --prefix ../infra-workflows/mermaid-lint && node ../infra-workflows/mermaid-lint/lint.mjs
npm ci --prefix ../infra-workflows/d2-lint && node ../infra-workflows/d2-lint/lint.mjs
```

Each prints `file:line` and the parser's message for each broken diagram. Changes to the linters go in `AardeYamz/infra-workflows`, not here.

The architecture overview is `docs/diagrams/architecture.d2`, rendered to `architecture.svg` next to it (README links both). CI lints the source but not the SVG, so when the architecture changes, update the `.d2`, re-render (command in its header) and commit both.

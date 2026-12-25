# Yannis Lam Portfolio Website v3 (v3.yannislam.org)

[![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-24%20%7C%2026-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Build & Test](https://github.com/AardeYamz/v3.yannislam.org/actions/workflows/build-test.yml/badge.svg)](https://github.com/AardeYamz/v3.yannislam.org/actions/workflows/build-test.yml)
[![CI](https://github.com/AardeYamz/v3.yannislam.org/actions/workflows/ci.yml/badge.svg)](https://github.com/AardeYamz/v3.yannislam.org/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/AardeYamz/v3.yannislam.org/badge)](https://scorecard.dev/viewer/?uri=github.com/AardeYamz/v3.yannislam.org)
[![Dependabot](https://img.shields.io/badge/dependencies-Dependabot-025E8C?logo=dependabot&logoColor=white)](https://github.com/dependabot)
[![Playwright](https://img.shields.io/badge/E2E-Playwright%201.65-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)](https://getbootstrap.com/)
[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![DNS & Email by Cloudflare](https://img.shields.io/badge/DNS%20%26%20Email-Cloudflare-F38020?logo=cloudflare&logoColor=white)](https://www.cloudflare.com/)
[![Google Analytics](https://img.shields.io/badge/Analytics-Google%20Analytics-E37400?logo=googleanalytics&logoColor=white)](https://marketingplatform.google.com/about/analytics/)
[![License: MIT](https://img.shields.io/badge/Code-MIT-yellow.svg)](LICENSE)
[![License: CC BY 4.0](https://img.shields.io/badge/Content-CC%20BY%204.0-lightgrey.svg)](LICENSE-CONTENT)

The source of [yannislam.org](https://yannislam.org): a public Angular 22 portfolio, prerendered to static HTML and served from Vercel. Nearly all page copy lives in `src/assets/config.json`, with translations in `config.zh.json`. Forked from [Lê Thanh Tuấn's Portfolio](https://github.com/lethanhtuan939/Portfolio), based on [José Hernández's](https://github.com/andresjosehr/andresjosehr-portfolio), adapted from [Brittany Chiang's](https://github.com/bchiang7/v4).

## Architecture

```mermaid
flowchart LR
    subgraph repo["v3.yannislam.org"]
        cfg["src/assets/config.json"]
        app["src/app/<br/>Angular components"]
        pin["theme.json<br/>pinned, hash-checked"]
    end
    theme["yl-theme"] -. "tokens, logos" .-> pin
    pin --> build["npm run build<br/>prerender"]
    cfg --> build
    app --> build
    ci["GitHub Actions<br/>Build & Test, CI"] --> build
    build --> vercel["Vercel"]
    dns["infra-dns<br/>Cloudflare"] -. "DNS" .-> vercel
    vercel --> site["yannislam.org"]
    ci --> previews["PR previews<br/>v3.yannisl.am/pull/N/"]
```

The full picture is in [`docs/diagrams/architecture.svg`](docs/diagrams/architecture.svg) (source: [`architecture.d2`](docs/diagrams/architecture.d2)).

- **App:** standalone components, signals, zoneless, `@angular/ssr` prerendering. Routes: `/`, `/projects`, `/projects/highschool`, `/aardeyamz`; keep `app.routes.ts` and `app.routes.server.ts` in step. Components read content only through `SiteConfigService`.
- **Build hooks:** before start, build, watch, test and e2e, `fetch-theme.js` downloads the theme files pinned in `theme.json` from `theme.yannislam.org`, and `fetch-logos.js` downloads the organization logos pinned in `logos.json` into the build (from the live site if a source no longer serves the pinned bytes). After build, `inject-env.js` fills in `GOOGLE_ANALYTICS_ID` (required on Vercel; `ALLOW_MISSING_ANALYTICS=1` lets a fork skip it).
- **Deploy:** Vercel builds only `main` (production; `vercel.json` sets the security headers and turns off Vercel's own branch builds, to stay under the Hobby cap of 100 deploys a day); PRs are previewed by `pr-previews-deploy.yml` at `v3.yannisl.am/pull/<n>/` (listed at `/pulls/`); each production deploy is tagged and released. `vercel-build-warnings.yml` and `pr-previews-deploy.yml` need `VERCEL_TOKEN`. `main` is merged into open PRs a few times a day (label `no-sync` opts out); every workflow and key is in [CI/CD and Deployment](wiki/CI-CD-and-Deployment.md).
- **Dependencies:** weekly Dependabot bumps with auto-merge for patch, minor and dev majors; Aikido triages advisories. Angular majors are upgraded by hand with `ng update`.

## Code structure

```
.github/
├── workflows/                # see wiki/CI-CD-and-Deployment.md
├── actionlint.yaml           # actionlint config
├── dependabot.yml
├── pr-previews/              # PR preview support files
└── pull_request_template.md
docs/                         # see docs/README.md
e2e/                          # Playwright specs + fixtures.ts
scripts/
├── fetch-theme.js                # pre-hook: yl-theme files at the theme.json pin -> src/generated/
├── fetch-logos.js                # pre-hook: organization logos at the logos.json pin -> src/generated/org-logos/
├── inject-env.js                 # postbuild: real GA ID over the inert placeholder
└── *.test.js                     # node --test (npm run test:scripts)
src/
├── app/
│   ├── components/
│   │   ├── general/          # header, footer, loading-screen
│   │   ├── home/             # banner (+ typewriter), floating-logos, logo-loop, about,
│   │   │                     # education, workhistory, contact, projects, projects-highschool,
│   │   │                     # project-links
│   │   └── other/aardeyamz/  # /aardeyamz page (+ namecard)
│   ├── directives/           # aos, fade-stagger, link-preview, logo-fallback
│   ├── icons/                # Inline SVG icon registry + <app-icon>
│   ├── pipes/linkify/        # Turns plain-text URLs into links
│   ├── services/             # site-config, language, theme, analytics, resume, scroll, seo
│   ├── utils/hydration.ts    # SSR/hydration helpers
│   ├── app.config.ts         # Browser providers
│   ├── app.config.server.ts  # Server (prerender) providers
│   ├── app.routes.ts         # Routes
│   └── app.routes.server.ts  # Prerender list
├── assets/
│   ├── config.json           # All page content (English)
│   ├── config.zh.json        # The same content in Simplified Chinese
│   ├── fonts/  images/
├── generated/                # yl-tokens.css (color tokens per [data-theme]), logos/<variant>.svg, logo-geometry.json and favicons/, fetched from yl-theme (git-ignored; see theme.json)
├── styles.scss               # Global styles
├── variables.scss            # SCSS aliases ($Primary, $Surface…) for the theme tokens
├── bootstrap-custom.scss     # Bootstrap overrides
├── fonts.scss                # @font-face (Calibre, SF Mono)
├── index.html                # gtag bootstrap, inert G-XXXXXXXXXX analytics ID
├── main.ts / main.server.ts
└── server.ts                 # Express entry for `outputMode: server` (not used by Vercel)
wiki/                         # GitHub wiki pages (published from here)
theme.json                    # pinned yl-theme version + SHA-256 per file
vercel.json                   # response headers, including the CSP
```

Every component follows the Angular trio (`.ts` / `.html` / `.scss`, plus a
`.spec.ts`). Components read content through `SiteConfigService`, never by
importing `config.json`.

## Editing content (`config.json`)

Nearly all page content is in [`src/assets/config.json`](src/assets/config.json).

| Key                                               | Holds                                                                                                    |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `siteMenu`                                        | Nav items                                                                                                |
| `about`                                           | Name, email, contact links, name-meaning cards and `experiences` (work, volunteering, education, skills) |
| `logos`, `logoAbout`                              | Logos and organization blurbs, matched by `logoKey`                                                      |
| `banner`, `footer`                                | Hero text and typewriter strings; footer links and credits                                               |
| `projects`                                        | Active projects, college and high school projects, previous versions of the site                         |
| `ui`                                              | Interface text (none goes in templates)                                                                  |
| `siteTitle`, `heading`, `subHeading`, `manifest*` | Page title and PWA manifest fields                                                                       |

The Chinese edition is [`src/assets/config.zh.json`](src/assets/config.zh.json), a
translation with exactly the same keys and list lengths (a unit test checks
this). Edit both files together. See
[`docs/changes/20261104-041538-chinese-edition.md`](docs/changes/20261104-041538-chinese-edition.md).

Match the shape of neighbouring entries: it is typed in `site-config.model.ts`, but the build does not validate the JSON. New social icons also go in `src/app/icons/icon-registry.ts`. Field-by-field detail: [Editing Content](wiki/Editing-Content.md).

## Related repos

| Repo                                                              | Role                                    |
| ----------------------------------------------------------------- | --------------------------------------- |
| [yl-theme](https://github.com/AardeYamz/yl-theme)                 | color tokens, logos and favicons        |
| [infra-workflows](https://github.com/AardeYamz/infra-workflows)   | shared CI workflows and diagram linters |
| [infra-dns](https://github.com/AardeYamz/infra-dns)               | Cloudflare DNS and email routing        |
| [v2.yannislam.org](https://github.com/AardeYamz/v2.yannislam.org) | the earlier Gatsby site                 |

## Contact

- **Email:** [email@yannislam.org](mailto:email@yannislam.org)
- **LinkedIn:** [/in/yannis-lam](https://linkedin.com/in/yannis-lam/)
- **GitHub:** [@AardeYamz](https://github.com/AardeYamz)

Bugs and ideas for this site: [open an issue](https://github.com/AardeYamz/v3.yannislam.org/issues). Security reports: see [SECURITY.md](SECURITY.md).

## Getting started

You need Node.js 24 or 26 (CI runs both).

```bash
npm install
npm start            # dev server at http://localhost:4200, reloads on save
npm run build        # prerender every route
```

The first `start` downloads the theme files, so `theme.yannislam.org` must be reachable. A local build without `GOOGLE_ANALYTICS_ID` warns and uses a placeholder. More in [Getting Started](wiki/Getting-Started.md).

## Testing

```bash
npx playwright install --with-deps chromium firefox webkit   # once per machine
npm test -- --no-watch   # Vitest unit tests, one run (plain npm test watches)
npm run test:scripts     # tests for the build scripts
npm run test:e2e         # Playwright; test:e2e:ui for interactive mode
npm run test:perf        # Lighthouse CI; test:perf:desktop for desktop
```

Unit tests stub child components, so page composition, navigation and theming are covered by the Playwright specs in `e2e/`. In new specs, wait with `gotoAndSettle()` from `e2e/fixtures.ts`, not `waitForTimeout()`. More in [Testing](wiki/Testing.md).

## Docs

- [Wiki](https://github.com/AardeYamz/v3.yannislam.org/wiki) (source in [`wiki/`](wiki/)): architecture and component diagrams, `config.json`, testing, CI/CD schedule and DNS.
- [docs/README.md](docs/README.md): index of change write-ups, plans and reviews.
- [CLAUDE.md](CLAUDE.md), [AGENTS.md](AGENTS.md): conventions and rules.
- [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- Code is [MIT](LICENSE); content is [CC BY 4.0](LICENSE-CONTENT).

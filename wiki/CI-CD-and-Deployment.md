# CI/CD and Deployment

```mermaid
flowchart TB
    PR["Pull request"] --> CI
    Push["Push to main"] --> CI
    Cron["Monday cron"] --> CI
    Manual["workflow_dispatch"] --> CI

    subgraph CI["Build & Test"]
        Unit["unit-tests"]
        Build["build"]
        Lighthouse["lighthouse"]
        E2E["e2e"]
        Build --> Lighthouse & E2E
    end

    PR --> Checks["CI"]
    Push --> Checks
    Cron --> Checks

    CI & Checks --> Gate{"All green?"}
    Gate -->|"no"| Fix["Fix and re-push"]
    Fix -.-> PR
    Gate -->|"yes"| Merge["Merge to main"]

    ThemeHost["theme.yannislam.org<br/>(yl-theme, pinned in theme.json)"] -.->|"fetch-theme.js in the<br/>pre* hooks of every build"| Build
    ThemeHost -.-> Vercel

    Merge --> Vercel["Vercel build + deploy"]
    Vercel --> Edge["Vercel Edge"]
    Vercel -->|"deployment_status"| Release["Release: tag + notes"]
    Merge --> Sync["Merge main into PRs<br/>(a few times a day, from a private repo)"]
```

## Build & Test jobs (`build-test.yml`)

| Job                      | Runs on                       | Needs   | What it does                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unit-tests`             | Node 24.x and 26.x            |         | `npm ci`, then Vitest in Playwright Chromium with coverage; uploads to Codecov from the 24.x leg                                                                                                                                            |
| `build`                  | Node 26.x                     |         | `npm run build`, prerendering every route; uploads the output as an artifact                                                                                                                                                                | ; skipped on documentation-only PRs, and e2e and Lighthouse with it |
| `build-warnings-comment` | Same-repo, non-Dependabot PRs | `build` | Keeps the build step's warning/error lines in one sticky PR comment                                                                                                                                                                         |
| `lighthouse`             | `mobile`, `desktop`           | `build` | Lighthouse CI against the build artifact                                                                                                                                                                                                    |
| `lighthouse-production`  | `mobile`, `desktop`           | none    | Weekly and on demand: scores for the live site, no gates                                                                                                                                                                                    |
| `e2e`                    | 2 shards, `fail-fast: false`  | `build` | Playwright against the build artifact (browsers cached on the Playwright version; only `main` saves them). PRs run Chromium and a mobile (Pixel 7) context and skip `@external`; pushes to `main` and the Monday run add Firefox and WebKit |

Every job that runs `npm ci` starts with `step-security/harden-runner` in `audit` mode: it records the job's outbound
connections and blocks none. The job log links the report. The PR preview build does the same
through the shared workflow's `harden-runner: true`.

A newer push to the same PR cancels the older run
(`concurrency: cancel-in-progress`). Pushes to `main` are never cancelled.

## Workflows

| Workflow                                                                                                                     | Trigger                                                                                             | What it does                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Build & Test](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/build-test.yml)                     | PR to `main`/`master`/`develop`; push to `main`; Mondays 07:00 UTC; manual                          | The jobs above                                                                                                                                                                                                                                |
| [CI](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/ci.yml)                                       | PR; push to `main`; Mondays 06:30 UTC; manual                                                       | One run of the shared `ci.yml`: diagram lint (mermaid and D2), actionlint, zizmor and dependency review (shared template). Checks are named `ci / <job>`. `main` is merged into open PRs a few times a day from a private repo, not from here |
| [OpenSSF Scorecard](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/scorecard.yml)                 | Push to `main`; branch protection changes; manual                                                   | Supply-chain posture scan, results in code scanning and the [Scorecard viewer](https://scorecard.dev/viewer/?uri=github.com/AardeYamz/v3.yannislam.org)                                                                                       |
| [Release](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/release.yml)                             | Vercel `deployment_status`                                                                          | On a successful Production deploy of `main`, tags `vYYYYMMDD-HHMMSS` and creates a release for that commit                                                                                                                                    |
| [PR previews](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/pr-previews.yml)                     | PR open/sync/reopen/close                                                                           | Builds the PR (and any open PR nobody has built yet) with `--base-href /pull/N/`, kept as artifact `pr-N-<sha>` for reuse (shared template)                                                                                                   |
| [PR previews deploy](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/pr-previews-deploy.yml)       | Dispatched by PR previews; manual                                                                   | Publishes every open same-repo PR's newest build together at `v3.yannisl.am/pull/N/` (listed at `/pulls/`) (separate static Vercel project), one deploy at a time, and comments the link (shared template)                                    |
| [Dependabot auto-merge](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/dependabot-auto-merge.yml) | `pull_request`                                                                                      | Waits for checks, then merges Dependabot patch/minor bumps and dev-only majors; production majors wait for review (shared template)                                                                                                           |
| [Retry failed runs](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/retry.yml)                     | Build & Test, CI, PR previews, PR previews deploy or Vercel build warnings finishing with a failure | Re-runs the failed jobs (up to 3 attempts, with backoff) only if one was lost with its runner (shutdown, lost contact); a real failure is left alone (shared template)                                                                        |
| [Vercel build warnings](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/vercel-build-warnings.yml) | Vercel `deployment_status`                                                                          | Fetches a non-production deploy's Vercel build log and keeps its warning/error lines in a sticky PR comment (needs `VERCEL_TOKEN`)                                                                                                            |
| [Wiki sync](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/workflows/wiki-sync.yml)                         | Push to `main` touching `wiki/`; manual                                                             | Mirrors `wiki/` into the GitHub wiki                                                                                                                                                                                                          |
| [Dependabot](https://github.com/AardeYamz/v3.yannislam.org/blob/main/.github/dependabot.yml)                                 | Mondays 06:00 UTC                                                                                   | Weekly `npm` and `github-actions` updates                                                                                                                                                                                                     |
| CodeQL                                                                                                                       | Push, PR                                                                                            | GitHub default setup (no workflow file)                                                                                                                                                                                                       |
| Vercel Git integration                                                                                                       | Push to `main`                                                                                      | Production deploy for `main`; other branches are not built (`git.deploymentEnabled` in `vercel.json`), to stay under the Hobby cap of 100 deploys a day. PR previews come from `pr-previews-deploy.yml`                                       |

## Keys and keeping PRs current

| Key                                                                            | Used by                      |
| ------------------------------------------------------------------------------ | ---------------------------- |
| Secret `VERCEL_TOKEN`; variables `VERCEL_ORG_ID`, `VERCEL_PREVIEWS_PROJECT_ID` | PR previews deploy           |
| Secret `VERCEL_TOKEN`                                                          | Vercel build warnings        |
| Secret `CODECOV_TOKEN` (optional; tokenless upload without it)                 | Build & Test coverage upload |
| `GITHUB_TOKEN` (made per run)                                                  | everything else              |

Secrets are per repo: every repo that uploads to Codecov needs its own `CODECOV_TOKEN`
(`gh secret set CODECOV_TOKEN -R <owner>/<repo>`, pasting the repo's upload token at the prompt).

Vercel's Git integration needs no key here. `main` is merged into every open PR a few times a day, from a private repo with a
one-hour GitHub App token; add the `no-sync` label to opt a PR out. Fork and Dependabot PRs are skipped.

Workflows marked _shared template_ are short callers of the reusable workflows
in the public [AardeYamz/infra-workflows](https://github.com/AardeYamz/infra-workflows)
repo, pinned by SHA: change the logic there, not here.

The Monday jobs are staggered (Dependabot 06:00, CI 06:30, Build & Test
07:00) so each sees what the one before it produced.

## DNS and delivery

```mermaid
flowchart LR
    Visitor["Visitor"] -->|"DNS lookup"| CF["Cloudflare DNS"]
    CF -->|"proxied A/CNAME"| Vercel["Vercel Edge"]
    Vercel -->|"serves site"| Visitor

    CF --> Mail["Cloudflare Email Routing"] --> Inbox["@yannislam.org inbox"]
    CF -.->|"legacy CNAMEs"| Netlify["Netlify (older sites)"]

    Build["Build (CI and Vercel)"] -->|"fetch theme files<br/>at the pinned version"| ThemeCF["theme.yannislam.org<br/>(DNS-only CNAME)"]
    ThemeCF --> ThemeVercel["Vercel: yl-theme project"]
```

| Concern      | Provider                         | Details                                                                                                                                             |
| ------------ | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS zone     | Cloudflare                       | `yannislam.org`                                                                                                                                     |
| Site         | Vercel                           | Proxied `A`/`CNAME` records point at Vercel Edge, which serves `dist/v3.yannislam.org/browser`                                                      |
| Email        | Cloudflare Email Routing         | MX/SPF/DKIM/DMARC for `@yannislam.org`                                                                                                              |
| PR previews  | Vercel (separate static project) | `v3.yannislam.org` is a DNS-only CNAME to Vercel and serves each open PR at `/pull/N/`                                                              |
| Legacy sites | Netlify                          | `alpha.`, `v1.` and `v2.` still point at earlier versions of the site                                                                               |
| Theme files  | Vercel (`yl-theme` project)      | `theme.yannislam.org` is a DNS-only CNAME to Vercel. The build downloads the pinned theme files from it, so a build needs that host to be reachable |

## Dependency security

- **[Dependabot](https://docs.github.com/en/code-security/dependabot)** opens
  the bump PRs: weekly `npm` and `github-actions` version updates from
  `.github/dependabot.yml` (Mondays 06:00 UTC, with a cooldown), and security
  updates from the repository settings, batched by the `security-updates`
  group.
- **[Aikido](https://www.aikido.dev)** triages them: it checks whether an
  advisory is reachable from shipped code, so a critical advisory in an
  unreachable dev dependency doesn't drown out real ones. It runs as a GitHub
  App with PR gating set in the Aikido dashboard; there is no Aikido job or
  secret in this repo.

Bumps are grouped: `angular` (the `@angular/*` packages and libraries tied to
an Angular major, which must move together), `testing`, and a
`minor-and-patch` catch-all. Other majors arrive one per PR so each can be
reverted alone. Angular majors are ignored by Dependabot and upgraded by hand
with `ng update`.

## Security headers

`vercel.json` sets the response headers, including a `Content-Security-Policy`. A new third-party script, frame, image host or connection must be added to that policy.

## Caching

`vercel.json` serves `/assets/(fonts|images)/*` as `public, max-age=31536000, immutable`, so a changed file under an existing name is not picked up for a year. Fonts and images are therefore only ever added under a new name. The resume is not served from here: it lives in [yl-resume](https://github.com/AardeYamz/yl-resume) at `https://resume.yannislam.org/resume.pdf`, which has its own caching.

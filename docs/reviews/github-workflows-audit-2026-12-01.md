# GitHub Actions audit: 2026-12-01

**Scope:** the nine files in `.github/workflows/`, plus `.github/dependabot.yml`, `.github/pr-previews/` and the
workflow-facing parts of `package.json`.

**Method:** a static read of every workflow file, `actionlint` 1.7.7 (clean at `origin/main` `015c7c7f`, and clean
after the fixes below), and a read of how the caller inputs are used. Nothing was run on GitHub's runners for this
audit, so no timing here is measured — where a finding is about time it is about *work that must happen*, not a number.

The shared templates in `AardeYamz/infra-workflows` are not in this repo and were not read. Findings that can only be
fixed there are marked **needs infra-workflows**; the caller-side fix or the reason there isn't one is given.

## Summary

| Severity | Count | Fixed in this PR |
|---|---|---|
| High | 2 | 2 |
| Medium | 6 | 3 |
| Low | 9 | 2 (1 partly) |

Findings are numbered `SEC-n`, `PERF-n` and `Q-n`; each one says whether this PR fixes it.

Nothing found is remotely exploitable on its own. The realistic threat to this repo is the same one
[`todo/security-review.md`](../todo/security-review.md) and
[`todo/github-actions-speed-and-hardening.md`](../todo/github-actions-speed-and-hardening.md) describe: what PR code and
PR-authored text can do to a token, a cache, a comment or a tag.

## Already known — not repeated here

These are open in other documents; this audit only records where they still show up in the workflow files:

- `paths-ignore` for docs-only PRs, a third e2e shard, Scorecard/harden-runner, `CODECOV_TOKEN` —
  [`todo/github-actions-speed-and-hardening.md`](../todo/github-actions-speed-and-hardening.md) §2.3, §2.4, §3.8.
- Branch protection on `main` and `gh pr merge --auto` — [`todo/security-review.md`](../todo/security-review.md) item 1.
- CSP breadth and `'unsafe-inline'` for scripts — [`todo/security-review.md`](../todo/security-review.md) items 2 and 8.

---

## Security

### SEC-1. The job that builds PR code holds `actions: write` — Medium (needs infra-workflows)

- **Where:** `.github/workflows/pr-previews.yml` — the `previews` job grants `contents: read`, `pull-requests: read`
  and `actions: write`, then calls `preview-build.yml`, which runs `npm ci` and `npm run build` on the PR's own
  `package.json`.
- **What:** `npm ci` and `npm run build` execute code the PR author controls (install scripts, `prebuild`/`postbuild`,
  the Angular builder). That code runs in the same job as a token that can dispatch and cancel workflow runs. For a
  fork PR GitHub downgrades the token to read-only, so the exposure is: any same-repo branch — which includes the ones
  the `infra-sites` GitHub App pushes merge commits to — plus any future contributor with write access.
- **Why it matters:** the token and the untrusted code should never be in the same container. A branch that can
  dispatch `pr-previews-deploy.yml` (VERCEL_TOKEN, `pull-requests: write`) is a privilege escalation from "can push a
  branch" to "can deploy".
- **Fix:** move the dispatch out of the build job in `preview-build.yml` into a second job that does no checkout and no
  install, with `actions: write` scoped to that job only; the build job keeps `contents: read`. Until then the caller
  cannot narrow it, because the reusable workflow's job is the one that holds the grant.
- **Status:** open.

### SEC-2. Dependabot auto-merge only waits for `Build & Test` — Medium

- **Where:** `.github/workflows/dependabot-auto-merge.yml` — `required-workflow: Build & Test`.
- **What:** since the shared-workflows move, `zizmor`, `actionlint`, the diagram lints and dependency review all report
  as `ci / <job>` checks of `.github/workflows/ci.yml` (the old standalone `security.yml` is gone). Auto-merge waits
  for `Build & Test`
  only, so a bump that dependency review fails — a newly published advisory, or a licence the policy rejects — can
  still be merged, and `main` has no branch protection to stop it (`todo/security-review.md` item 1).
  The file's own header comment still says it waits for "(Build & Test, Security, ...)", which is the state before the
  shared workflows landed.
- **Fix:** pass both workflow names to `required-workflow` (a list, in `infra-workflows`) or gate auto-merge on
  `ci / ci` as well; then restore branch protection with both as required checks. The comment in the caller now states
  the real gate so the gap is not mistaken for coverage.
- **Status:** comment corrected in this PR; the gate itself is open and needs infra-workflows.

### SEC-3. PR-controlled build output is pasted into a bot comment — Low (fixed)

- **Where:** `.github/workflows/build-test.yml` (`build-warnings-comment`) and
  `.github/workflows/vercel-build-warnings.yml`. Both wrap the collected lines in a ` ``` ` fence.
- **What:** the lines come from a build the PR author controls. A build that prints ` ``` ` closes the fence, and
  everything after it is rendered as Markdown by a comment authored by `github-actions[bot]` — a link, a fake
  "maintainer note", or an image on someone else's host. `vercel-build-warnings.yml` also posts the log of a *fork*
  PR's Vercel preview deployment.
- **Fix (applied):** backticks are stripped from the collected lines and the body uses `~~~` fences, which a log line
  cannot close. `build-test.yml` also gained the secret-redaction `sed` that only the Vercel workflow had — the same
  lines can carry `npm warn` output naming env vars.
- **Verify:** a build printing `~~~` and `token=abc` produces a comment whose fences survive and whose token reads
  `token[redacted]`.
- **Status:** fixed in this PR.

### SEC-4. PR previews are served without framing, HSTS or CSP headers — Low (fixed, partly)

- **Where:** `.github/workflows/pr-previews-deploy.yml` writes `site/vercel.json` inline; it set `X-Robots-Tag`,
  `Referrer-Policy`, `X-Content-Type-Options` and `Cache-Control` only.
- **What:** every preview of every PR is served from the shared preview host with no `X-Frame-Options`, no HSTS, no
  COOP and no CSP — while the site itself (`vercel.json`) sets seven. Nothing stops any site from framing a preview
  page, and a preview runs the PR's own code on an origin shared with the other previews.
- **Fix (applied):** the policy moved to `.github/pr-previews/vercel.json`, beside `index.html` and `prs.jq`, and
  gained `X-Frame-Options: DENY`.
- **Still open:** a CSP for the previews. It cannot simply copy `vercel.json` — previews of unrelated PRs would then
  need every host those PRs add. Decide whether previews should carry a strict `default-src 'self'` plus the two
  CDNs `index.html` uses, or their own report-only copy of the production policy.
- **Status:** partly fixed in this PR.

### SEC-5. `release.yml` tags any deployment that calls itself Production — Low

- **Where:** `.github/workflows/release.yml` — `deployment_status` → `contents: write` when
  `deployment.environment == 'Production'`.
- **What:** the environment name is chosen by whoever creates the deployment. It is Vercel today, and the PR-previews
  project does not produce these events because it is not connected to Git (see the comment in
  `pr-previews-deploy.yml`). If that project is ever connected to Git, its `--prod` deploys would also look like
  Production and this workflow would tag PR preview commits as releases.
- **Fix:** gate on the deployment's payload/project as well (for example `deployment.payload.projectId` against the
  production project, or `deployment.creator.login`), and say so in the header comment.
- **Status:** open.

### SEC-6. No `CODEOWNERS` protection for the workflow files — advisory

- **Where:** the repository root (no `CODEOWNERS` file).
- **What:** a `pull_request` run executes the workflow file from the PR head. A change to `.github/workflows/` is
  therefore both the thing that will run and the thing being reviewed, and nothing marks it as needing a different
  review than a copy edit.
- **Fix:** a `CODEOWNERS` entry for `/.github/` so a workflow change always requests the owner, and — once branch
  protection exists — make that a required review. Cheap; no functional change.
- **Status:** open (advisory).

---

## Performance

### PERF-1. The two unit-test legs race for one Angular cache key — High (fixed)

- **Where:** `.github/workflows/build-test.yml`, `unit-tests`, `Cache Angular build artifacts`:
  `key: ${{ runner.os }}-angular-${{ hashFiles('package-lock.json') }}`.
- **What:** both Node legs write the same key at the same time, so one of the two post-job saves fails to reserve it —
  the exact failure the Playwright cache was fixed for (`todo/github-actions-speed-and-hardening.md` §2.1, Bug 2). The
  step is also a cache entry that never reflects the leg that made it.
- **Fix (applied):** the key gains `${{ matrix.node-version }}`. The shared `restore-keys` prefix still lets either leg
  restore the other's entry, so nothing is lost.
- **Verify:** on the next run, no `Failed to save: Unable to reserve cache with key …-angular-` line in either leg's
  post-job log.
- **Status:** fixed in this PR.

### PERF-2. The unit-test legs download Chromium and its apt dependencies on every run — High (fixed)

- **Where:** `.github/workflows/build-test.yml`, `unit-tests`, `Install Chromium for unit tests`
  (`npx playwright install --with-deps chromium`).
- **What:** the Angular unit-test builder runs Vitest in Playwright's Chromium, so both matrix legs download it — and
  `--with-deps` apt-installs ~180 packages — with no cache and no `cache-hit` guard. The `e2e` job already does this
  properly; this job is the only one left paying the full cost, twice per run.
- **Fix (applied):** the same shape the `e2e` job uses: resolve the Playwright version, cache `~/.cache/ms-playwright`
  keyed on version + `chromium` + Node version (the matrix dimension also keeps the two legs off each other's
  reservation), install only on a miss, and run `install-deps` alone on a hit.
- **Verify:** the second run of the job logs a cache hit and no browser download block.
- **Status:** fixed in this PR.

### PERF-3. The release check gets slower with every deploy, forever — Medium (fixed)

- **Where:** `.github/workflows/release.yml`, `Skip if commit is already released`:
  `gh api --paginate "repos/$REPO/releases"`.
- **What:** a release is created per production deployment, and the check pages through *all* of them (30 per page)
  on every deployment, then sums the per-page counts with `awk`. The cost grows without bound while the answer is
  almost always "no release yet".
- **Fix (applied):** one request for the newest 100 releases (`?per_page=100`). Missing an older one is harmless: the
  result would be a second tag on a commit that was already tagged, not a wrong release.
- **Verify:** the step makes one API call in the log (`gh api` prints nothing, but the step's duration and the
  absence of paging are visible with `GH_DEBUG=api` locally).
- **Status:** fixed in this PR.

### PERF-4. `npm run test:scripts` runs once per Node version — Medium (fixed)

- **Where:** `.github/workflows/build-test.yml`, `unit-tests`, `Run build script tests`.
- **What:** `scripts/*.test.js` are plain `node --test` files with no Node-version branch, and they run identically on
  both legs of the matrix.
- **Fix (applied):** gated on the primary leg, the same way the Codecov upload already is.
- **Status:** fixed in this PR.

### PERF-5. Every job that builds re-downloads the theme assets — Low

- **Where:** the `prebuild`/`pretest` hooks in `package.json` → `scripts/fetch-theme.js`, run by `unit-tests` (×2),
  `build` and the e2e preview path.
- **What:** `src/generated/` is git-ignored, so a fresh CI checkout never has the files and each of those jobs fetches
  the same hash-pinned set from `theme.yannislam.org`. It is a hard dependency on one host being up for CI to be green
  at all, and it repeats work three times per run.
- **Fix:** `actions/cache` on `src/generated`, keyed on `hashFiles('theme.json')` — the pin already guarantees the
  contents, so the cache is safe by construction (a corrupt entry fails the hash check and is re-fetched). Smaller
  alternative: keep it and accept the three fetches, but note the single-host dependency somewhere.
- **Status:** open.

---

## Code quality

### Q-1. The sticky-comment logic is duplicated and has already diverged — Medium (needs infra-workflows)

- **Where:** `.github/workflows/build-test.yml` (`build-warnings-comment`) and
  `.github/workflows/vercel-build-warnings.yml`.
- **What:** ~35 lines of the same logic — marker comment, `gh api --paginate` over the PR's comments, `PATCH` if found
  else `POST`, `head -c 60000` cap — exist twice. They have drifted where it matters: only the Vercel copy redacted
  secrets (SEC-3), the filters differ (`grep -E` vs a `jq` `test()`), and the two comments are formatted differently.
  Two copies of a security-relevant filter means one of them will be updated alone next time.
- **Fix:** one `sticky-comment.yml` (inputs: marker, heading, file) in `infra-workflows`, plus the redaction/fence
  hardening inside it, and have both callers use it. The audit's SEC-3 and Q-2 fixes were applied to both copies by
  hand as an interim step, which is exactly the cost this item is about.
- **Status:** open (needs infra-workflows). Parity applied in this PR.

### Q-2. A `null` log line makes the warnings job silently claim success — Medium (fixed)

- **Where:** `.github/workflows/vercel-build-warnings.yml`, the `jq` filter:
  `select((.level == "warning" or .level == "error") or (.text | test("WARNING|ERROR|npm warn")))`.
- **What:** Vercel's event stream includes entries without a `text` field. `test()` on `null` aborts `jq` with a
  non-zero exit; the pipeline's `|| true` swallows it, leaving an empty `vercel-warnings.txt`, and the comment then
  says "no warnings or errors in the build log" — a false negative from the one job whose purpose is to surface them.
- **Fix (applied):** `(.text // "") | test(...)` and `.text // empty`, so a missing field is simply not a match and a
  real `jq` failure still shows up as a truncated list rather than a confident "none".
- **Status:** fixed in this PR.

### Q-3. `site/vercel.json` is built from an inline heredoc — Low (fixed)

- **Where:** `.github/workflows/pr-previews-deploy.yml`, `stage-command`.
- **What:** a 20-line JSON document lives inside a YAML block scalar inside a reusable-workflow input. Its two
  siblings — `index.html` and `prs.jq` — live in `.github/pr-previews/`, where they are edited and reviewed as files;
  this one cannot be syntax-checked, diffed, or linted as JSON (`$schema` is declared in a string no editor reads).
- **Fix (applied):** moved to `.github/pr-previews/vercel.json`; the stage step is now
  `cp .github/pr-previews/vercel.json site/vercel.json`.
- **Status:** fixed in this PR.

### Q-4. Vestigial branch filters — Low

- **Where:** `.github/workflows/build-test.yml`, `pull_request.branches: [main, master, develop]`.
- **What:** this repo has one long-lived branch. `master` and `develop` do not exist, and the two comments that point
  at the workflow's behaviour ("one weekly cron per repo", the concurrency scoping) all assume `main`.
- **Fix:** `branches: [main]`. Left out of this PR only to keep the trigger change separate from the fixes.
- **Status:** open.

### Q-5. `retry.yml` matches workflows by display name — Low

- **Where:** `.github/workflows/retry.yml`, `workflows: ["Build & Test", "CI", ...]` (passed to `retry-failed.yml`).
- **What:** display names are not identifiers. Renaming a workflow (the `ci.yml` header alone documents two renames in
  its history) silently stops its retries, and nothing fails to tell you.
- **Fix:** a comment listing the file names each entry must stay in step with, or an input that takes workflow file
  names in `infra-workflows`. Also consider whether `CI` should be retried at all: a zizmor or actionlint finding is
  deterministic, so three attempts only cost three runs.
- **Status:** open.

### Q-6. `${{ }}` interpolation into `run:` where the file's own rule forbids it — Low

- **Where:** `.github/workflows/build-test.yml`, `Run Playwright tests`:
  `${{ matrix.shard }}` and the `schedule`-conditional `--grep-invert @external` expression.
- **What:** both values are constants, so this is not template injection today — but the `Install Playwright browsers`
  step right above carries a comment explaining why `PW_BROWSERS` is expanded by the shell rather than interpolated.
  The file states one rule and applies it in one of the two places.
- **Fix:** put both in `env:` (`SHARD: ${{ matrix.shard }}`, `EXCLUDE_EXTERNAL: ${{ ... }}`) and expand them in the
  script, matching the existing pattern.
- **Status:** open.

---

## Checked, no finding

Recorded so a later pass does not re-derive them:

- **Action pins.** Every `uses:` is a 40-character SHA with a trailing version comment; no tags anywhere.
- **Credentials.** Every checkout sets `persist-credentials: false`; `wiki-sync.yml` passes its token as
  `http.extraheader` and masks it with `::add-mask::`.
- **Token scope.** `permissions:` is `contents: read` in `ci.yml` and `build-test.yml`, `{}` at top level in
  `release.yml`, `vercel-build-warnings.yml`, `retry.yml` and `pr-previews-deploy.yml`, with the write scopes attached
  to the one job that needs them (SEC-1 is the one place this is not enough).
- **Timeouts.** Every job has one (`10`–`20` minutes).
- **Concurrency.** `cancel-in-progress` is scoped to pull requests in both pipelines that run on `main`, and the two
  deploy-side workflows serialise without cancelling.
- **Untrusted text in `prs.json` / the preview index.** `.github/pr-previews/prs.jq` emits PR titles and branch names
  as JSON values, and `index.html` renders them with `textContent` and `a.href`, never `innerHTML`. A PR titled
  `<img src=x onerror=…>` shows up as text. No XSS.
- **`stage-command` input.** PR titles, branches and the theme version reach `jq`/`sed` as file contents, not as shell
  text; `{{THEME}}` comes from the tracked `theme.json`.
- **`vercel-build-warnings.yml` URL handling.** `DEPLOY_URL` is reduced to a host and rejected unless it matches
  `^[a-z0-9-]+\.vercel\.app$` before it reaches `curl`, so the deployment payload cannot redirect the authenticated
  request.
- **`deployment_status` trust.** Both workflows on that trigger only ever run the default branch's copy, so a PR
  cannot alter the script that has `contents: write` / `pull-requests: write`.
- **Secrets in logs.** Neither job echoes a token; the Vercel log lines (the most likely place for a leaked value) are
  redacted, and after this PR so are the Actions build warnings.

## Not verifiable from this repo

- The shared templates' contents and whether `required-workflow` accepts a list (SEC-2), and whether `preview-build.yml`
  has its own job-level `permissions:` that would make SEC-1 narrower than it looks.
- Whether `pr-previews.yml`'s `closed` event does any build work before dispatching the deploy. If it does, every
  closed PR costs a full `npm ci` + build for nothing; if the template short-circuits, nothing to do.
- Whether branch protection exists on `main` (the API is not reachable from this session).
- Real timings. Every performance item above is about duplicated or unbounded work; none is backed by a run
  measurement, unlike `todo/github-actions-speed-and-hardening.md` §2.

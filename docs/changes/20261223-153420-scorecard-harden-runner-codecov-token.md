Date: 2026-12-23 15:34:20

# Scorecard, harden-runner and a Codecov token

The optional items left from the CI hardening plan (issue #489).

- `scorecard.yml` runs OpenSSF Scorecard on pushes to `main`. It has no schedule, to keep one weekly cron per repo.
- `harden-runner` runs in `audit` mode in the `build-test.yml` jobs that run `npm ci`. Moving to `block` needs an
  allowlist built from the recorded connections.
- The PR preview build turns it on with `harden-runner: true` on the shared `preview-build.yml`.
- The coverage upload passes `secrets.CODECOV_TOKEN`. Until the owner adds that secret, and on fork and Dependabot PRs,
  it uploads without a token as before.

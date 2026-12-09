Date: 2026-12-02 00:07:06

# Token broker pilot: retries and preview dispatch with an App token

GitHub starts no `workflow_run` workflow for a run that `GITHUB_TOKEN` started. `pr-previews.yml` dispatched
`pr-previews-deploy.yml` with `GITHUB_TOKEN`, so `retry.yml` never heard about a deploy lost with its runner, and
infra-sites' hourly sweep re-ran it up to an hour late. The same held for a run that `retry.yml` itself re-ran.

## What changed

- **`pr-previews.yml`**: `preview-build.yml` runs with `dispatch: false`, and a new `dispatch` job
  (`preview-dispatch-broker.yml`, infra-workflows v1.6.0) starts the deploy. That job runs no PR code and is the only one
  with `id-token: write`.
- **`retry.yml`**: `retry-failed.yml` runs with `rerun: false` and only decides; a new `rerun` job
  (`retry-broker.yml`) re-runs the failed jobs.
- Both new jobs prove who they are to the token broker (AardeYamz/infra-token-broker, a Cloudflare Worker at the repo
  variable `BROKER_URL`) and get a one-hour token of the AardeYamz automation App: Actions write, this repo only. The
  broker's policy allows `retry` only on `main` from `workflow_run`, and `preview-dispatch` only from `pull_request`,
  each only from its shared workflow.
- **Fallback:** without a token from the broker (not deployed, no key, refused, down) both use `GITHUB_TOKEN`, exactly
  as before, and the hourly sweep still covers lost runs.

## State on 2026-12-02 00:07:06 UTC

The broker is deployed without the App key, so every allowed request gets 502 and falls back. This first stage checks
real OIDC tokens and the Workers runtime against the policy. Next: add the key (infra-token-broker README), then check
that a preview deploy has the App as actor and is followed by a Retry failed runs run.

## Leaving the pilot

Drop the `dispatch` and `rerun` jobs and the `dispatch: false` and `rerun: false` inputs, or unset `BROKER_URL` (both
jobs then use `GITHUB_TOKEN`).

## Added: PR sync on push (2026-12-02)

`sync.yml` (infra-workflows `sync-prs-broker.yml`, v1.7.0) merges `main` into every open, behind PR right after each
push to `main`, as the App, with the broker's `sync` grant (Contents, Workflows and Pull requests write on this repo,
from that workflow on `main` only). infra-sites' hourly sync stays as the backstop, and without a broker token the job
does nothing.

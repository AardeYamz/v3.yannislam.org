# CI: finish the speed and hardening plan

Closes out [issue 370](https://github.com/AardeYamz/v3.yannislam.org/issues/370).

- Documentation-only pull requests skip `build`, e2e and Lighthouse (job-level
  skip, because `build` is a required check).
- Lighthouse runs in Playwright's pinned Chromium.
- A weekly `lighthouse-production` job records the live site's scores.
- Budgets re-baselined; link names, heading order, best practices and total
  blocking time now fail the job.
- Work history and name card headings no longer skip a level.

Dropped: a third e2e shard (tests take 81-96 s, so it would save under 30 s) and
folding the `credentials` job (that workflow no longer exists).

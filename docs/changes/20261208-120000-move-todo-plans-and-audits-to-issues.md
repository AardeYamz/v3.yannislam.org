Date: 2026-12-08 12:00:00

# Move the to-do plans and audits to GitHub issues

Removed `docs/todo/`, the four audit and security-review documents in `docs/reviews/`, and the wiki's Open Work page. Their open items are issues on the Personal Sites board (https://github.com/AardeYamz/v3.yannislam.org/issues/366 to https://github.com/AardeYamz/v3.yannislam.org/issues/372); the files stay in git history, linked from those issues. The PR reviews (`pr-16`, `pr-24`) stay. Docs, wiki and code comments that pointed at the removed files now point at the issues.

Date: 2026-12-03 02:59:30

# PR Previews Grid Logic In Its Own File

The table's script moved from `.github/pr-previews/index.html` to `grid.js` beside it, unchanged in behaviour.
`pr-previews-deploy.yml` copies it into the site. Scripts run in order (`defer`): AG Grid, then `grid.js`.

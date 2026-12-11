Date: 2026-12-11 01:57:16

# PR previews grid moved to infra-workflows

The AG Grid index page is now `preview-index` in AardeYamz/infra-workflows (v1.20.0), switched on by `index-path` in
`pr-previews-deploy.yml`. `.github/pr-previews/` keeps only `vercel.json`; the template, script, jq filter and
`scripts/pr-previews-prs.test.js` are gone, with the filter's tests now in the shared repo. AG Grid moves to 37.0.0.

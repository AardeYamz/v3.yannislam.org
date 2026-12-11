// Writes the index.html that the development build (and so `ng serve`) uses,
// with the analytics placeholder already replaced by the inert ID.
//
// src/index.html has to keep the literal %GOOGLE_ANALYTICS_ID%: only
// scripts/inject-env.js substitutes it, and only after `ng build`, because the
// real ID is a deployment secret. Under `ng serve` nothing has replaced it
// yet, so the dev server would hand the browser a gtag.js URL with
// %GOOGLE_ANALYTICS_ID% in it — a meaningless ID, requested from Google on
// every dev page load. This writes the same markup with the inert
// G-XXXXXXXXXX in its place, and angular.json's `development` configuration
// builds that file instead of src/index.html. Production is untouched: it
// keeps the placeholder and `postbuild` substitutes the real ID (or the inert
// one, off Vercel).
//
// Runs before `start`, `watch`, `test` and `test:e2e` (see package.json): the
// unit-test builder compiles the `development` configuration too, so the file
// must exist for `npm test` as well. The output goes to tmp/ (git-ignored)
// rather than src/, so it is never mistaken for a source file.
const fs = require('node:fs');
const path = require('node:path');
const { GA_PLACEHOLDER } = require('./inject-env.js');

const SOURCE = path.join(__dirname, '..', 'src', 'index.html');
const TARGET = path.join(__dirname, '..', 'tmp', 'index.dev.html');

// The token src/index.html carries and scripts/inject-env.js replaces.
const PLACEHOLDER = '%GOOGLE_ANALYTICS_ID%';

// Pure: the source markup in, the dev markup out. Both the gtag.js URL and the
// gtag('config', …) call carry the token, so replace every occurrence.
function renderDevIndex(html) {
  return html.split(PLACEHOLDER).join(GA_PLACEHOLDER);
}

function writeDevIndex(sourcePath = SOURCE, targetPath = TARGET) {
  const html = fs.readFileSync(sourcePath, 'utf8');
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, renderDevIndex(html));
  return targetPath;
}

if (require.main === module) {
  const written = writeDevIndex();
  console.log(
    `[dev-index] Wrote ${path.relative(path.join(__dirname, '..'), written)} ` +
      `with the inert analytics placeholder "${GA_PLACEHOLDER}"`,
  );
}

module.exports = { renderDevIndex, writeDevIndex, PLACEHOLDER, TARGET };

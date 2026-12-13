// Regenerates src/assets/resume-manifest.json with the newest-dated resume
// file in src/assets/resume/, so ResumeService never has to hardcode a
// filename that goes stale the next time the resume is updated.
//
// Runs as a pre-step before both `ng serve` and `ng build` (see
// package.json's pre* hooks), because ResumeService imports this file as a
// TS module at compile time — unlike scripts/inject-env.js, which only
// patches the built index.html *after* `ng build`, this has to exist
// *before* compilation starts so it also works under `ng serve`.
//
// Requiring this file has no side effects (the manifest is written only when
// it runs as the entry point), so the lookup can be unit tested:
// scripts/generate-resume-manifest.test.js.
const fs = require('node:fs');
const path = require('node:path');

const RESUME_DIR = path.join(__dirname, '..', 'src', 'assets', 'resume');
const MANIFEST_PATH = path.join(__dirname, '..', 'src', 'assets', 'resume-manifest.json');

// Matches "<anything> YYYYMMDD.pdf", e.g. "Yannis Lam Resume 20260706.pdf".
const RESUME_FILENAME_PATTERN = /^.+ (\d{8})\.pdf$/i;

// Returns the newest "<name> YYYYMMDD.pdf" in `resumeDir`, or null when there
// is no such file. `resumeDir` is a parameter so the tests can point it at a
// temporary directory.
function resolveLatestResumeFilename(resumeDir = RESUME_DIR) {
  if (!fs.existsSync(resumeDir)) {
    console.warn(`[generate-resume-manifest] Resume directory not found at ${resumeDir}`);
    return null;
  }

  const dated = fs.readdirSync(resumeDir)
    .map((filename) => {
      const match = filename.match(RESUME_FILENAME_PATTERN);
      return match ? { filename, date: match[1] } : null;
    })
    .filter(Boolean);

  if (dated.length === 0) {
    console.warn(`[generate-resume-manifest] No files matching "<name> YYYYMMDD.pdf" found in ${resumeDir}`);
    return null;
  }

  // Newest date first. Two files with the same date would otherwise be picked
  // in readdir order, which is not the same on every filesystem, so the
  // filename breaks the tie: the same directory always resolves to the same
  // manifest, and the loser is visible in the filename. Commit one date per
  // resume anyway — the URL is what changes when the PDF does.
  dated.sort((a, b) => b.date.localeCompare(a.date) || a.filename.localeCompare(b.filename));
  return dated[0].filename;
}

function writeManifest(filename, manifestPath = MANIFEST_PATH) {
  fs.writeFileSync(manifestPath, JSON.stringify({ filename }) + '\n');
  console.log(`[generate-resume-manifest] Wrote ${path.basename(manifestPath)} (filename: ${filename ?? 'none'})`);
}

if (require.main === module) {
  writeManifest(resolveLatestResumeFilename());
}

module.exports = { resolveLatestResumeFilename, writeManifest, RESUME_FILENAME_PATTERN };

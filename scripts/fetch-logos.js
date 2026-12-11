// Downloads the organization logos that config.json's `logos` map shows (Voya, UMass, Braintree, Home Depot and the
// rest) and writes them under src/generated/org-logos/ (git-ignored), which angular.json serves at
// assets/images/org-logos/. The page then loads every logo from its own origin: no hotlink to a school, church or
// company CDN that can 404, block a referrer or change a redirect, and the browser opens no connection to those
// hosts for an image.
//
// logos.json pins one URL, file name and SHA-256 per logo. The config entry points at the served path, so a logo
// that changed at the source fails the build instead of silently swapping the picture; re-pin it with:
//
//   node scripts/fetch-logos.js          fetch what is missing or wrong (the pre* hooks in package.json run this)
//   node scripts/fetch-logos.js --bump   download every logo again, pin the new bytes and rewrite logos.json
//
// The pin records the bytes as the source serves them, which is not always the format the URL ends in (Squarespace
// answers a .png URL with WebP), so `file` in logos.json carries the real format and the extension the site serves.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const PIN = path.join(ROOT, 'logos.json');
const OUT_DIR = path.join(ROOT, 'src', 'generated', 'org-logos');
const CONFIG = path.join(ROOT, 'src', 'assets', 'config.json');
// Where angular.json copies OUT_DIR inside the build, and so the path a config entry uses.
const PUBLIC_DIR = 'assets/images/org-logos';
const ALLOWED = new Set(['.svg', '.png', '.jpg', '.webp']);

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// The files a fork can be trusted with: a relative name with a known image extension, so a pin can never write
// outside OUT_DIR or ship an HTML file as a logo.
function target(name, outDir = OUT_DIR) {
  if (typeof name !== 'string' || name !== path.basename(name) || !ALLOWED.has(path.extname(name).toLowerCase())) {
    throw new Error(`logos.json lists ${name}, which is not a plain image file name`);
  }
  return path.join(outDir, name);
}

const defaultFetch = (url) => fetch(url, { signal: AbortSignal.timeout(30000) });

async function get(url, fetchImpl) {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Writes every logo in the pin whose file is missing or does not match its pinned hash. Returns the keys it fetched.
async function ensureLogos({ pin = JSON.parse(fs.readFileSync(PIN, 'utf8')), outDir = OUT_DIR, fetchImpl = defaultFetch } = {}) {
  const fetched = [];
  for (const [key, { url, file, sha256: want }] of Object.entries(pin.files)) {
    const out = target(file, outDir);
    if (fs.existsSync(out) && sha256(fs.readFileSync(out)) === want) continue;
    const data = await get(url, fetchImpl);
    if (sha256(data) !== want) {
      throw new Error(`${key}: ${url} served different bytes than logos.json pins; run node scripts/fetch-logos.js --bump to accept them`);
    }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    fetched.push(key);
  }
  return fetched;
}

// Downloads every pinned logo again, then rewrites logos.json with the hashes (and files) of what the sources
// serve now. This is the only way a logo changes: a deliberate, reviewable commit to logos.json.
async function bump({ pin = JSON.parse(fs.readFileSync(PIN, 'utf8')), outDir = OUT_DIR, fetchImpl = defaultFetch } = {}) {
  const files = {};
  for (const key of Object.keys(pin.files).sort()) {
    const { url, file } = pin.files[key];
    const out = target(file, outDir);
    const data = await get(url, fetchImpl);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    files[key] = { url, file, sha256: sha256(data) };
    console.log(`[fetch-logos] ${key}: ${data.length} B`);
  }
  fs.writeFileSync(PIN, JSON.stringify({ files }, null, 2) + '\n');
  console.log('[fetch-logos] pinned every logo in logos.json');
}

// Every logo config.json shows from a remote URL, so a content edit that hotlinks a new logo is visible in review.
function remoteLogoSources(config = JSON.parse(fs.readFileSync(CONFIG, 'utf8'))) {
  return Object.entries(config.logos ?? {})
    .filter(([, logo]) => /^https?:/.test(logo.src ?? ''))
    .map(([key]) => key);
}

async function main() {
  if (process.argv.includes('--bump')) return bump();
  const pin = JSON.parse(fs.readFileSync(PIN, 'utf8'));
  const fetched = await ensureLogos({ pin });
  console.log(`[fetch-logos] ${fetched.length ? `fetched ${fetched.length} logo(s)` : 'already in src/generated/org-logos'}`);
}

if (require.main === module) {
  main().catch((e) => { console.error(`[fetch-logos] ${e.message}`); process.exit(1); });
}

module.exports = { ensureLogos, bump, target, sha256, remoteLogoSources, OUT_DIR, PUBLIC_DIR };

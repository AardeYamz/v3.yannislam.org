const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ensureLogos, target, sha256, remoteLogoSources } = require('./fetch-logos.js');

const BODIES = {
  voya: Buffer.from('<svg viewBox="0 0 100 20"></svg>\n'),
  umassAmherst: Buffer.from('png bytes'),
};
const FILES = { voya: 'voya.svg', umassAmherst: 'umass-amherst.png' };
const pin = (bodies = BODIES) => ({
  files: Object.fromEntries(
    Object.entries(bodies).map(([key, body]) => [key, { url: `https://example.com/${FILES[key]}`, file: FILES[key], sha256: sha256(body) }])
  )
});
// Answers each URL with the body registered for its key.
const okFetch = (bodies = BODIES, calls = []) => async (url) => {
  calls.push(url);
  const key = Object.keys(FILES).find((k) => url.endsWith(FILES[k]));
  return { ok: true, status: 200, arrayBuffer: async () => bodies[key] };
};
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fetch-logos-'));

test('downloads every pinned logo to where the build serves it', async () => {
  const outDir = tmpDir();
  const calls = [];
  assert.deepEqual(await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch(BODIES, calls) }), ['voya', 'umassAmherst']);
  assert.deepEqual(fs.readFileSync(path.join(outDir, 'voya.svg')), BODIES.voya);
  assert.deepEqual(fs.readFileSync(path.join(outDir, 'umass-amherst.png')), BODIES.umassAmherst);
  assert.deepEqual(calls, ['https://example.com/voya.svg', 'https://example.com/umass-amherst.png']);
});

test('leaves logos that already match the pin, with no network', async () => {
  const outDir = tmpDir();
  await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() });
  const fetchImpl = async () => { throw new Error('should not fetch'); };
  assert.deepEqual(await ensureLogos({ pin: pin(), outDir, fetchImpl }), []);
});

test('downloads only the logo that is missing', async () => {
  const outDir = tmpDir();
  await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() });
  fs.rmSync(path.join(outDir, 'voya.svg'));
  assert.deepEqual(await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() }), ['voya']);
});

test('refuses a logo whose bytes differ from the pin, and names --bump', async () => {
  const outDir = tmpDir();
  const changed = { ...BODIES, voya: Buffer.from('<svg>new logo</svg>') };
  await assert.rejects(ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch(changed) }), /voya: .*different bytes.*--bump/s);
  assert.equal(fs.existsSync(path.join(outDir, 'voya.svg')), false);
});

test('replaces a stale file with the pinned one', async () => {
  const outDir = tmpDir();
  fs.writeFileSync(path.join(outDir, 'voya.svg'), 'old');
  await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() });
  assert.deepEqual(fs.readFileSync(path.join(outDir, 'voya.svg')), BODIES.voya);
});

test('reports an HTTP error', async () => {
  const fetchImpl = async () => ({ ok: false, status: 404 });
  await assert.rejects(ensureLogos({ pin: pin(), outDir: tmpDir(), fetchImpl }), /404/);
});

test('rejects a pinned name that could escape the output folder or is not an image', () => {
  assert.throws(() => target('../escape.svg', tmpDir()), /not a plain image file name/);
  assert.throws(() => target('logo.html', tmpDir()), /not a plain image file name/);
  assert.throws(() => target(undefined, tmpDir()), /not a plain image file name/);
});

test('config.json holds no remote logo: every logo comes from the build', () => {
  assert.deepEqual(remoteLogoSources(), []);
});

test('logos.json and config.json agree on every file', () => {
  const pin = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'logos.json'), 'utf8'));
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'assets', 'config.json'), 'utf8'));
  const served = Object.entries(config.logos)
    .filter(([, logo]) => logo.src.startsWith('assets/images/org-logos/'))
    .map(([key, logo]) => [key, path.basename(logo.src)])
    .sort();
  const pinned = Object.entries(pin.files)
    .map(([key, entry]) => [key, entry.file])
    .sort();
  assert.deepEqual(served, pinned);
  // cbcgb is the one logo with no file: `data:,` forces the generated placeholder.
  assert.equal(Object.keys(config.logos).length, pinned.length + 1);
});

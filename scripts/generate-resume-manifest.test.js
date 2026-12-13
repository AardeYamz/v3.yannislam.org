const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { resolveLatestResumeFilename, writeManifest } = require('./generate-resume-manifest.js');

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'resume-manifest-'));

// A temporary resume directory holding one empty file per name.
function dirWithFiles(filenames) {
  const dir = tmpDir();
  for (const filename of filenames) {
    fs.writeFileSync(path.join(dir, filename), '');
  }
  return dir;
}

// The "no match" and "no directory" paths warn on purpose; keep the test
// output readable without hiding the warning from a real run.
const silenceWarn = (t) => t.mock.method(console, 'warn', () => {});

test('picks the newest date, not the first or last file in the directory', (t) => {
  silenceWarn(t);
  const dir = dirWithFiles([
    'Yannis Lam Resume 20260101.pdf',
    'Yannis Lam Resume 20261119.pdf',
    'Yannis Lam Resume 20260706.pdf',
  ]);
  assert.equal(resolveLatestResumeFilename(dir), 'Yannis Lam Resume 20261119.pdf');
});

test('ignores files that do not match "<name> YYYYMMDD.pdf"', (t) => {
  silenceWarn(t);
  const dir = dirWithFiles([
    'README.md',
    'Yannis Lam Resume.pdf',            // no date
    'Yannis Lam Resume 2026070.pdf',    // seven digits
    'Yannis Lam Resume 20260706.docx',  // not a PDF
    'Yannis Lam Resume 20260706.PDF',   // uppercase extension still counts
  ]);
  assert.equal(resolveLatestResumeFilename(dir), 'Yannis Lam Resume 20260706.PDF');
});

test('returns null when no file matches', (t) => {
  const warn = silenceWarn(t);
  const dir = dirWithFiles(['notes.txt']);

  assert.equal(resolveLatestResumeFilename(dir), null);
  assert.match(warn.mock.calls[0].arguments[0], /No files matching/);
});

test('returns null when the directory does not exist', (t) => {
  const warn = silenceWarn(t);

  assert.equal(resolveLatestResumeFilename(path.join(tmpDir(), 'missing')), null);
  assert.match(warn.mock.calls[0].arguments[0], /Resume directory not found/);
});

test('two files with the same date resolve the same way every time', (t) => {
  silenceWarn(t);
  const names = ['Yannis Lam Resume 20260706.pdf', 'A Yannis Lam 20260706.pdf'];

  // Both file orders read as a directory listing would, in either order.
  for (const order of [names, [...names].reverse()]) {
    const dir = dirWithFiles(order);
    assert.equal(resolveLatestResumeFilename(dir), 'A Yannis Lam 20260706.pdf');
  }
});

test('writes {"filename": ...} and nothing else', () => {
  const manifestPath = path.join(tmpDir(), 'resume-manifest.json');

  writeManifest('Yannis Lam Resume 20260706.pdf', manifestPath);

  assert.equal(
    fs.readFileSync(manifestPath, 'utf8'),
    '{"filename":"Yannis Lam Resume 20260706.pdf"}\n',
  );
});

test('writes a null filename when there is no resume', () => {
  const manifestPath = path.join(tmpDir(), 'resume-manifest.json');

  writeManifest(null, manifestPath);

  assert.equal(fs.readFileSync(manifestPath, 'utf8'), '{"filename":null}\n');
});

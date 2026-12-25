const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  SOURCES,
  MIRROR,
  ensureLogos,
  target,
  sha256,
  remoteLogoSources,
} = require("./fetch-logos.js");

const BODIES = {
  voya: Buffer.from('<svg viewBox="0 0 100 20"></svg>\n'),
  umassAmherst: Buffer.from("png bytes"),
};
const pin = (bodies = BODIES) => ({
  files: Object.fromEntries(
    Object.entries(bodies).map(([key, body]) => [key, sha256(body)]),
  ),
});
// Answers each URL with the body registered for its key.
const okFetch =
  (bodies = BODIES, calls = []) =>
  async (url) => {
    calls.push(url);
    const key = Object.keys(BODIES).find((k) => url === SOURCES[k].url);
    return { ok: true, status: 200, arrayBuffer: async () => bodies[key] };
  };
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "fetch-logos-"));
const noWait = { sleep: async () => {} }; // the retry pauses are real seconds; the tests that fail a source skip them

test("downloads every pinned logo to where the build serves it", async () => {
  const outDir = tmpDir();
  const calls = [];
  assert.deepEqual(
    await ensureLogos({
      pin: pin(),
      outDir,
      fetchImpl: okFetch(BODIES, calls),
    }),
    ["voya", "umassAmherst"],
  );
  assert.deepEqual(fs.readFileSync(path.join(outDir, "voya.svg")), BODIES.voya);
  assert.deepEqual(
    fs.readFileSync(path.join(outDir, "umass-amherst.png")),
    BODIES.umassAmherst,
  );
  assert.deepEqual(calls, [SOURCES.voya.url, SOURCES.umassAmherst.url]);
});

test("leaves logos that already match the pin, with no network", async () => {
  const outDir = tmpDir();
  await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() });
  const fetchImpl = async () => {
    throw new Error("should not fetch");
  };
  assert.deepEqual(await ensureLogos({ pin: pin(), outDir, fetchImpl }), []);
});

test("downloads only the logo that is missing", async () => {
  const outDir = tmpDir();
  await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() });
  fs.rmSync(path.join(outDir, "voya.svg"));
  assert.deepEqual(
    await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() }),
    ["voya"],
  );
});

test("refuses a logo whose bytes differ from the pin, and names --bump", async () => {
  const outDir = tmpDir();
  const changed = { ...BODIES, voya: Buffer.from("<svg>new logo</svg>") };
  await assert.rejects(
    ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch(changed) }),
    /voya: .*different bytes.*--bump/s,
  );
  assert.equal(fs.existsSync(path.join(outDir, "voya.svg")), false);
});

test("replaces a stale file with the pinned one", async () => {
  const outDir = tmpDir();
  fs.writeFileSync(path.join(outDir, "voya.svg"), "old");
  await ensureLogos({ pin: pin(), outDir, fetchImpl: okFetch() });
  assert.deepEqual(fs.readFileSync(path.join(outDir, "voya.svg")), BODIES.voya);
});

// The source of every logo answers with `source`, the live site with the pinned bytes.
const mirrorFetch = (source) => async (url) =>
  url.startsWith(MIRROR)
    ? { ok: true, status: 200, arrayBuffer: async () => BODIES.voya }
    : source();

for (const [name, source] of [
  [
    "serves different bytes",
    () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => Buffer.from("changed"),
    }),
  ],
  ["answers with an error", () => ({ ok: false, status: 404 })],
  [
    "cannot be reached",
    () => {
      throw new Error("fetch failed");
    },
  ],
]) {
  test(`takes the pinned logo from the live site when the source ${name}`, async (t) => {
    const warn = t.mock.method(console, "warn", () => {});
    const outDir = tmpDir();
    const one = pin({ voya: BODIES.voya });
    assert.deepEqual(
      await ensureLogos({
        pin: one,
        outDir,
        fetchImpl: mirrorFetch(source),
        ...noWait,
      }),
      ["voya"],
    );
    assert.deepEqual(
      fs.readFileSync(path.join(outDir, "voya.svg")),
      BODIES.voya,
    );
    const notes = warn.mock.calls.map((c) => c.arguments[0]);
    assert.match(
      notes.find((n) => /live site/.test(n)),
      /voya: .*using the copy on the live site/,
    );
  });
}

test("reports an HTTP error", async () => {
  const fetchImpl = async () => ({ ok: false, status: 404 });
  await assert.rejects(
    ensureLogos({ pin: pin(), outDir: tmpDir(), fetchImpl, ...noWait }),
    /404/,
  );
});

test("retries a transient error from the source, then takes the logo from it", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const outDir = tmpDir();
  const calls = [];
  let fails = 1; // the first request is refused, as umass.edu once was in CI
  const fetchImpl = async (url) => {
    calls.push(url);
    if (url === SOURCES.voya.url && fails-- > 0)
      return { ok: false, status: 403 };
    return okFetch()(url);
  };
  const waits = [];
  assert.deepEqual(
    await ensureLogos({
      pin: pin({ voya: BODIES.voya }),
      outDir,
      fetchImpl,
      sleep: async (ms) => waits.push(ms),
    }),
    ["voya"],
  );
  assert.deepEqual(calls.filter((u) => u === SOURCES.voya.url).length, 2);
  assert.deepEqual(waits, [1000]);
  assert.deepEqual(fs.readFileSync(path.join(outDir, "voya.svg")), BODIES.voya);
  assert.equal(warn.mock.calls.length, 1);
  assert.doesNotMatch(warn.mock.calls[0].arguments[0], /live site/);
});

test("gives up after the last retry and then uses the live copy", async (t) => {
  t.mock.method(console, "warn", () => {});
  const calls = [];
  const fetchImpl = mirrorFetch(async () => {
    calls.push(1);
    return { ok: false, status: 503 };
  });
  const waits = [];
  await ensureLogos({
    pin: pin({ voya: BODIES.voya }),
    outDir: tmpDir(),
    fetchImpl,
    sleep: async (ms) => waits.push(ms),
  });
  assert.equal(calls.length, 3);
  assert.deepEqual(waits, [1000, 3000]);
});

test("does not retry a logo that serves different bytes", async (t) => {
  t.mock.method(console, "warn", () => {});
  const calls = [];
  const fetchImpl = mirrorFetch(async () => {
    calls.push(1);
    return {
      ok: true,
      status: 200,
      arrayBuffer: async () => Buffer.from("changed"),
    };
  });
  await ensureLogos({
    pin: pin({ voya: BODIES.voya }),
    outDir: tmpDir(),
    fetchImpl,
    sleep: async () => assert.fail("no pause expected"),
  });
  assert.equal(calls.length, 1);
});

test("rejects a pinned key that has no logged source", async () => {
  await assert.rejects(
    ensureLogos({
      pin: { files: { notALogo: "abc" } },
      outDir: tmpDir(),
      fetchImpl: okFetch(),
    }),
    /notALogo, which has no source/,
  );
});

test("rejects a pinned name that could escape the output folder or is not an image", () => {
  assert.throws(
    () => target("../escape.svg", tmpDir()),
    /not a plain image file name/,
  );
  assert.throws(
    () => target("logo.html", tmpDir()),
    /not a plain image file name/,
  );
  assert.throws(
    () => target(undefined, tmpDir()),
    /not a plain image file name/,
  );
});

test("every source is a literal https URL with an image file name", () => {
  for (const [key, { url, file }] of Object.entries(SOURCES)) {
    assert.match(url, /^https:\/\//, key);
    assert.doesNotThrow(() => target(file, tmpDir()), key);
  }
});

test("config.json holds no remote logo: every logo comes from the build", () => {
  assert.deepEqual(remoteLogoSources(), []);
});

test("logos.json and config.json agree on every file", () => {
  const pin = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "logos.json"), "utf8"),
  );
  const config = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "..", "src", "assets", "config.json"),
      "utf8",
    ),
  );
  const served = Object.entries(config.logos)
    .filter(([, logo]) => logo.src.startsWith("assets/images/org-logos/"))
    .map(([key, logo]) => [key, path.basename(logo.src)])
    .sort();
  const pinned = Object.entries(SOURCES)
    .map(([key, source]) => [key, source.file])
    .sort();
  assert.deepEqual(served, pinned);
  assert.deepEqual(
    Object.keys(pin.files).sort(),
    Object.keys(SOURCES).sort(),
    "logos.json pins every source and nothing else",
  );
  // cbcgb is the one logo with no file: `data:,` forces the generated placeholder.
  assert.equal(Object.keys(config.logos).length, pinned.length + 1);
});

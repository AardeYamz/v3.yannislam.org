const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  resolveValue,
  substituteHtml,
  REPLACEMENTS,
  GA_PLACEHOLDER,
} = require("./inject-env.js");

const ga = REPLACEMENTS.find((r) => r.env === "GOOGLE_ANALYTICS_ID");
const VARS = ["GOOGLE_ANALYTICS_ID", "GOOGLE_ANALYTICS"];
const SRC_INDEX = path.join(__dirname, "..", "src", "index.html");

function withEnv(env, fn) {
  const saved = Object.fromEntries(VARS.map((k) => [k, process.env[k]]));
  VARS.forEach((k) => delete process.env[k]);
  Object.assign(process.env, env);
  try {
    return fn();
  } finally {
    VARS.forEach((k) => delete process.env[k]);
    for (const [k, v] of Object.entries(saved))
      if (v !== undefined) process.env[k] = v;
  }
}

// What main() does to one file, for a given environment.
function build(html, env = {}) {
  return withEnv(env, () =>
    substituteHtml(html, [{ ...ga, ...resolveValue(ga) }]),
  );
}

test("placeholder is inert, never a real-looking ID", () => {
  assert.equal(GA_PLACEHOLDER, "G-XXXXXXXXXX");
});

test("unset variable falls back to the placeholder with a problem", () => {
  const r = withEnv({}, () => resolveValue(ga));
  assert.equal(r.value, GA_PLACEHOLDER);
  assert.match(r.problem, /not set/);
});

test("a whitespace-only variable is reported as blank, not unset", () => {
  const r = withEnv({ GOOGLE_ANALYTICS_ID: "  " }, () => resolveValue(ga));
  assert.equal(r.value, GA_PLACEHOLDER);
  assert.match(r.problem, /GOOGLE_ANALYTICS_ID is set but blank/);
});

test("valid ID is used, trimmed and unquoted", () => {
  const r = withEnv({ GOOGLE_ANALYTICS_ID: ' "G-ABC123XYZ" ' }, () =>
    resolveValue(ga),
  );
  assert.deepEqual(r, { value: "G-ABC123XYZ", problem: null });
});

test("the GOOGLE_ANALYTICS alias is accepted", () => {
  const r = withEnv({ GOOGLE_ANALYTICS: "G-ABC123" }, () => resolveValue(ga));
  assert.equal(r.value, "G-ABC123");
});

for (const bad of [
  "UA-12345-1",
  "g-abc123",
  "G-abc123",
  "G-",
  "G-AB C",
  'G-ABC123"><script>',
]) {
  test(`malformed ID ${JSON.stringify(bad)} is rejected`, () => {
    const r = withEnv({ GOOGLE_ANALYTICS_ID: bad }, () => resolveValue(ga));
    assert.equal(r.value, GA_PLACEHOLDER);
    assert.match(r.problem, /not a valid value/);
  });
}

test("swaps every placeholder for the real ID", () => {
  const html = `<script src="gtag/js?id=${GA_PLACEHOLDER}"></script><script src="gtag-init.js"></script>`;

  const out = build(html, { GOOGLE_ANALYTICS_ID: "G-ABC123" });

  assert.equal(
    out,
    `<script src="gtag/js?id=G-ABC123"></script><script src="gtag-init.js"></script>`,
  );
  assert.equal(out.includes(GA_PLACEHOLDER), false);
});

test("a build with no ID leaves the inert placeholder untouched", () => {
  const html = `<script src="gtag/js?id=${GA_PLACEHOLDER}"></script><script src="gtag-init.js"></script>`;

  assert.equal(build(html, {}), html);
  assert.equal(build(html, { GOOGLE_ANALYTICS_ID: "not-a-ga4-id" }), html);
});

test("nothing else in the markup changes", () => {
  const html =
    '<!doctype html>\n<html lang="en">\n<body><app-root></app-root></body>\n</html>\n';

  assert.equal(build(html, {}), html);
});

test("src/index.html ships the inert placeholder, so the dev server reports nowhere", () => {
  // The dev server serves this file as written: if the inert ID were not in it,
  // `ng serve` would request gtag.js with no usable ID, and a real ID here
  // would become the fallback for every build without a variable.
  const html = fs.readFileSync(SRC_INDEX, "utf8");

  assert.ok(
    html.includes(`gtag/js?id=${GA_PLACEHOLDER}`),
    "src/index.html must carry the inert ID in the gtag.js URL",
  );
  assert.ok(
    html.includes('<script src="gtag-init.js"></script>'),
    "src/index.html must load the gtag bootstrap",
  );
  assert.equal(
    html.includes("%GOOGLE_ANALYTICS_ID%"),
    false,
    "the old %…% token is gone",
  );
});

test("building the real index.html with an ID leaves no placeholder behind", () => {
  const out = build(fs.readFileSync(SRC_INDEX, "utf8"), {
    GOOGLE_ANALYTICS_ID: "G-ABC123",
  });

  assert.ok(out.includes(`gtag/js?id=G-ABC123`));
  assert.equal(out.includes(GA_PLACEHOLDER), false);
});

test("gtag-init.js configures the ID from the gtag.js script URL", (t) => {
  const script = {
    src: "https://www.googletagmanager.com/gtag/js?id=G-ABC123",
  };
  // It is a browser script, so lend it the two globals it reads, then load it.
  Object.assign(globalThis, {
    window: globalThis,
    document: { querySelector: () => script },
  });
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.dataLayer;
  });

  require("../src/gtag-init.js");

  assert.deepEqual(Array.from(globalThis.dataLayer.at(-1)), [
    "config",
    "G-ABC123",
  ]);
});

test("the CSP is enforced and allows no unlisted inline script", () => {
  // ZAP's CSP rule (10055) is ignored in .zap/rules.tsv, so guard this here.
  const vercel = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "vercel.json"), "utf8"),
  );
  const csp = vercel.headers
    .flatMap((block) => block.headers)
    .find((header) => header.key === "Content-Security-Policy").value;
  const scriptSrc = csp
    .split(";")
    .find((directive) => directive.trim().startsWith("script-src"));

  assert.doesNotMatch(scriptSrc, /'unsafe-(inline|eval)'/);
});

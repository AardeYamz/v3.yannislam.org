// Downloads the organization logos that config.json's `logos` map shows (Voya, UMass, Braintree, Home Depot and the
// rest) and writes them under src/generated/org-logos/ (git-ignored), which angular.json serves at
// assets/images/org-logos/. The page then loads every logo from its own origin: no hotlink to a school, church or
// company CDN that can 404, block a referrer or change a redirect, and the browser opens no connection to those
// hosts for an image.
//
// SOURCES below is the only place a logo's URL appears, and every value is a literal: nothing read from a file or
// an environment variable is ever requested. `logos.json` pins a SHA-256 per logo, so a logo that changed at the
// source fails the build instead of silently swapping the picture, unless the live site still serves the pinned
// bytes: then the build takes them from there and warns. The repo holds no logo, so the live site is the spare copy.
// A new or re-pinned logo is not live yet, so it must come from its source. Re-pin with:
//
//   node scripts/fetch-logos.js          fetch what is missing or wrong (the pre* hooks in package.json run this)
//   node scripts/fetch-logos.js --bump   download every logo again, pin the new bytes and rewrite logos.json
//
// The pin records the bytes as the source serves them, which is not always the format the URL ends in (Squarespace
// answers a .png URL with WebP), so `file` carries the real format and the extension the site serves.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..");
const PIN = path.join(ROOT, "logos.json");
const OUT_DIR = path.join(ROOT, "src", "generated", "org-logos");
const CONFIG = path.join(ROOT, "src", "assets", "config.json");
// Where angular.json copies OUT_DIR inside the build, and so the path a config entry uses.
const PUBLIC_DIR = "assets/images/org-logos";
// Production, which serves the logos of the last deploy. Used only when a source fails, and checked like one.
const MIRROR = `https://yannislam.org/${PUBLIC_DIR}`;
const ALLOWED = new Set([".svg", ".png", ".jpg", ".webp"]);

// One entry per `logoKey` in config.json that has a picture. These URLs are the pin's source of truth and stay
// literals here: a URL read from a file would be a request to wherever that file says. A new logo is a new entry
// here plus a hash in logos.json, both in one commit.
const SOURCES = {
  voya: {
    url: "https://cdn.voya.com/global/images/logo/1.0.1/logo.svg",
    file: "voya.svg",
  },
  umassAmherst: {
    url: "https://www.umass.edu/brand/sites/default/files/styles/tile_max_250px/public/2025-10/Seal%20Small-PMS_Black3.png",
    file: "umass-amherst.png",
  },
  umassResLife: {
    url: "https://pbs.twimg.com/profile_images/642029086622113792/R_xe0hTC_400x400.png",
    file: "umass-reslife.png",
  },
  manningCICS: {
    url: "https://pbs.twimg.com/profile_images/905902678026354688/c_4AcKhd_400x400.jpg",
    file: "manning-cics.jpg",
  },
  braintreePS: {
    url: "https://graph.facebook.com/BraintreeEDU/picture?width=720&height=720",
    file: "braintree-ps.jpg",
  },
  homeDepot: {
    url: "https://corporate.homedepot.com/sites/default/files/image_gallery/THD_logo.jpg",
    file: "home-depot.jpg",
  },
  projectRise: {
    url: "https://www.thayer.org/uploaded/themes/project_rise_18/images/Horizontal_W_Thayer_1.png",
    file: "project-rise.png",
  },
  epicMovement: {
    url: "https://epicmovement.com/wp-content/uploads/sites/39/2026/03/RGB-Endorsed.png",
    file: "epic-movement.png",
  },
  craigsDoors: {
    url: "https://images.squarespace-cdn.com/content/v1/5a68c543c027d8520a74c74a/658c179a-80ed-4f21-bec2-be3c907f57bf/craigs-2.png",
    file: "craigs-doors.webp",
    headers: { Accept: "image/webp" },
  },
  fbcAmherst: {
    url: "https://images.squarespace-cdn.com/content/v1/60f4e051476ec73ef23d5056/abbbe5eb-523c-4002-bea2-87677a31045c/FBC+Logo_Primary.png",
    file: "fbc-amherst.webp",
    // The CDN picks WebP or PNG from Accept, and fetch's default `*/*` now gets PNG: ask for the pinned WebP.
    headers: { Accept: "image/webp" },
  },
  ariseYouth: {
    url: "https://images.squarespace-cdn.com/content/5c7d8e4cc2ff6107242ff5f6/1556760518783-TJ3O5QM4FWX1FTQVVKGS/ARISElogoBMGrayFinal.png?format=1500w&content-type=image%2Fpng",
    file: "arise-youth.webp",
  },
};

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

// The files a fork can be trusted with: a relative name with a known image extension, so a pin can never write
// outside OUT_DIR or ship an HTML file as a logo.
function target(name, outDir = OUT_DIR) {
  if (
    typeof name !== "string" ||
    name !== path.basename(name) ||
    !ALLOWED.has(path.extname(name).toLowerCase())
  ) {
    throw new Error(
      `logos.json lists ${name}, which is not a plain image file name`,
    );
  }
  return path.join(outDir, name);
}

const defaultFetch = (url, headers) =>
  fetch(url, { headers, signal: AbortSignal.timeout(30000) });

async function get(url, fetchImpl, headers) {
  const res = await fetchImpl(url, headers);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// A source can fail once for no lasting reason: umass.edu answered 403 to one CI run (#414). Such a failure (an error
// status or no connection) is retried after a pause before the live copy is tried. Bytes that differ are not retried:
// a changed logo is a real change, and it falls through to the live copy as before.
const RETRY_WAITS_MS = [1000, 3000]; // before the 2nd and 3rd attempt
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function getWithRetry(url, fetchImpl, headers, sleep) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await get(url, fetchImpl, headers);
    } catch (e) {
      if (attempt >= RETRY_WAITS_MS.length) throw e;
      console.warn(`[fetch-logos] ${url}: ${e.message}; retrying`);
      await sleep(RETRY_WAITS_MS[attempt]);
    }
  }
}

// The pinned bytes of one logo: from its source, or from MIRROR when the source fails or serves something else.
async function getPinned(key, source, want, fetchImpl, sleep) {
  const problems = [];
  for (const [url, headers] of [
    [source.url, source.headers],
    [`${MIRROR}/${source.file}`],
  ]) {
    try {
      const data = await getWithRetry(url, fetchImpl, headers, sleep);
      if (sha256(data) !== want)
        throw new Error(`${url} served different bytes than logos.json pins`);
      if (problems.length)
        console.warn(
          `[fetch-logos] ${key}: ${problems[0]}; using the copy on the live site`,
        );
      return data;
    } catch (e) {
      problems.push(e.message);
    }
  }
  throw new Error(
    `${key}: ${problems.join("; ")}; run node scripts/fetch-logos.js --bump to accept what the source serves now`,
  );
}

// Writes every logo in the pin whose file is missing or does not match its pinned hash. Returns the keys it fetched.
async function ensureLogos({
  pin = JSON.parse(fs.readFileSync(PIN, "utf8")),
  outDir = OUT_DIR,
  fetchImpl = defaultFetch,
  sleep = pause,
} = {}) {
  const fetched = [];
  for (const [key, want] of Object.entries(pin.files)) {
    const source = SOURCES[key];
    if (!source)
      throw new Error(
        `logos.json pins ${key}, which has no source in scripts/fetch-logos.js`,
      );
    const out = target(source.file, outDir);
    if (fs.existsSync(out) && sha256(fs.readFileSync(out)) === want) continue;
    const data = await getPinned(key, source, want, fetchImpl, sleep);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    fetched.push(key);
  }
  return fetched;
}

// Downloads every logo again, then rewrites logos.json with the hashes of what the sources serve now. This is the
// only way a logo changes: a deliberate, reviewable commit to logos.json.
async function bump({ outDir = OUT_DIR, fetchImpl = defaultFetch } = {}) {
  const files = {};
  for (const key of Object.keys(SOURCES).sort()) {
    const { url, file, headers } = SOURCES[key];
    const out = target(file, outDir);
    const data = await get(url, fetchImpl, headers);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    files[key] = sha256(data);
    console.log(`[fetch-logos] ${key}: ${data.length} B`);
  }
  fs.writeFileSync(PIN, JSON.stringify({ files }, null, 2) + "\n");
  console.log("[fetch-logos] pinned every logo in logos.json");
}

// Every logo config.json shows from a remote URL, so a content edit that hotlinks a new logo is visible in review.
function remoteLogoSources(
  config = JSON.parse(fs.readFileSync(CONFIG, "utf8")),
) {
  return Object.entries(config.logos ?? {})
    .filter(([, logo]) => /^https?:/.test(logo.src ?? ""))
    .map(([key]) => key);
}

async function main() {
  if (process.argv.includes("--bump")) return bump();
  const pin = JSON.parse(fs.readFileSync(PIN, "utf8"));
  const fetched = await ensureLogos({ pin });
  console.log(
    `[fetch-logos] ${fetched.length ? `fetched ${fetched.length} logo(s)` : "already in src/generated/org-logos"}`,
  );
}

if (require.main === module) {
  main().catch((e) => {
    console.error(`[fetch-logos] ${e.message}`);
    process.exit(1);
  });
}

module.exports = {
  SOURCES,
  MIRROR,
  ensureLogos,
  bump,
  target,
  sha256,
  remoteLogoSources,
  OUT_DIR,
  PUBLIC_DIR,
};

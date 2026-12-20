// Replaces the inert analytics placeholder in every built *.html file with the
// deployment's GA4 measurement ID, taken from process.env so the ID never has
// to be committed. Runs as a postbuild step (see package.json).
//
// src/index.html carries the inert G-XXXXXXXXXX itself, both in the gtag.js
// URL and in the gtag('config', ...) call. Nothing else shows that file to a
// browser unbuilt: `ng serve` serves it as written, and a local `ng build`
// only runs this script, which leaves the inert value in place when there is
// no ID to swap in. So the dev server and a local build behave the same way
// and report to no property, while a deployment gets the real ID.
//
// Fails closed on deployments: a Vercel build that can't resolve
// GOOGLE_ANALYTICS_ID exits non-zero instead of quietly shipping the inert
// placeholder. There is deliberately no real fallback ID — the old one was
// this site's own measurement ID, so a fork or a project with the variable
// missing silently reported its visitors into someone else's analytics.
//
// Every route is prerendered (app.routes.server.ts), so the build writes one
// HTML file per route under DIST_DIR (index.html, index.csr.html,
// projects/index.html, projects/highschool/index.html, aardeyamz/index.html,
// ...) plus whatever the server output adds. All of them come from the same
// src/index.html template and carry the same placeholder, so a direct load of
// any non-root route needs this walk to have GA actually wired up rather than
// shipping the literal placeholder.
//
// The SSR output under SERVER_DIR embeds those same HTML templates as .mjs
// string literals (assets-chunks/*_html.mjs) for on-demand rendering, so it is
// patched too — Vercel serves browser/ statically today, but a prerender or
// SSR host would otherwise ship the literal placeholder again.
const fs = require('node:fs');
const path = require('node:path');

const DIST_DIR = path.join(__dirname, '..', 'dist', 'v3.yannislam.org', 'browser');
const SERVER_DIR = path.join(__dirname, '..', 'dist', 'v3.yannislam.org', 'server');

// Vercel sets VERCEL=1 for every build it runs — preview and production
// alike. Both are real deployments served to the public, so an unresolvable
// analytics ID there is a configuration error worth stopping the build over,
// not something to paper over with a default.
const IS_DEPLOY_BUILD = process.env.VERCEL === '1';

// Deliberate opt-out for a deployment that wants no analytics at all
// (e.g. a fork). Without it, such a project could not be deployed: the build
// would fail every time for want of an env var it never intended to set.
const ALLOW_MISSING_ANALYTICS = process.env.ALLOW_MISSING_ANALYTICS === '1';

// Not a real GA4 property, and the value src/index.html ships. gtag.js still
// loads and initialises, but against an ID that matches no property, so no
// hits are collected anywhere.
const GA_PLACEHOLDER = 'G-XXXXXXXXXX';

// env: process.env var to read, pattern: what a usable value must look like,
// hint: shown when it doesn't, placeholder: the inert value in src/index.html
// that a usable value replaces (and that stays when the var is unset).
const REPLACEMENTS = [
  {
    env: 'GOOGLE_ANALYTICS_ID',
    pattern: /^G-[A-Z0-9]+$/,
    hint: 'a GA4 measurement ID looks like G-ABC123XYZ',
    placeholder: GA_PLACEHOLDER,
  },
];

// The Vercel project's variable is named GOOGLE_ANALYTICS (no _ID suffix), so
// accept it as an alias for GOOGLE_ANALYTICS_ID.
const ENV_ALIASES = { GOOGLE_ANALYTICS_ID: ['GOOGLE_ANALYTICS'] };

// Dashboard-pasted values often carry stray whitespace or quotes, which would
// silently break the gtag.js URL; trim them and reject anything that isn't a
// value the pattern accepts.
//
// Returns { value, problem } — problem is null when the env var supplied a
// usable value, or a short human-readable reason when it didn't, in which
// case `value` is the inert placeholder.
function resolveValue({ env, pattern, hint, placeholder }) {
  const names = [env, ...(ENV_ALIASES[env] || [])];
  const source = names.find((name) => process.env[name]);
  const raw = (process.env[source] || '').trim().replace(/^["']|["']$/g, '');

  if (!source) {
    return {
      value: placeholder,
      problem: `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} not set`,
    };
  }
  if (!raw) {
    return {
      value: placeholder,
      problem: `${source} is set but blank`,
    };
  }
  if (!pattern.test(raw)) {
    return {
      value: placeholder,
      problem: `"${raw}" (from ${source}) is not a valid value — ${hint}`,
    };
  }
  return { value: raw, problem: null };
}

// Swaps each placeholder for its resolved value in one string. A build with no
// usable ID resolves to the placeholder itself, so that pass changes nothing
// and the inert ID stays exactly as src/index.html wrote it.
function substituteHtml(html, resolved) {
  return resolved.reduce(
    (out, { placeholder, value }) => out.split(placeholder).join(value),
    html,
  );
}

function findFiles(dir, extensions) {
  const results = [];
  if (!fs.existsSync(dir)) {
    return results;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFiles(fullPath, extensions));
    } else if (entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension))) {
      results.push(fullPath);
    }
  }
  return results;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error(`[inject-env] Could not find build output at ${DIST_DIR}`);
    process.exit(1);
  }

  const htmlFiles = findFiles(DIST_DIR, ['.html']);
  if (htmlFiles.length === 0) {
    console.error(`[inject-env] No .html files found under ${DIST_DIR}`);
    process.exit(1);
  }

  // Server output is optional (outputMode could be static); only patch it when
  // the build produced it.
  const targetFiles = [...htmlFiles, ...findFiles(SERVER_DIR, ['.html', '.mjs'])];

  // Resolve and validate everything before writing anything, so a build that
  // fails here never leaves a half-substituted dist/ directory behind.
  const resolved = REPLACEMENTS.map((replacement) => ({
    ...replacement,
    ...resolveValue(replacement),
  }));
  const unresolved = resolved.filter((replacement) => replacement.problem);

  if (unresolved.length > 0) {
    const fatal = IS_DEPLOY_BUILD && !ALLOW_MISSING_ANALYTICS;

    for (const { env, problem, placeholder } of unresolved) {
      if (fatal) {
        console.error(`[inject-env] ${env}: ${problem}`);
      } else {
        console.warn(
          `[inject-env] ${env}: ${problem}; leaving the inert placeholder ` +
            `"${placeholder}" in place — nothing will be reported to any analytics property.`,
        );
      }
    }

    if (fatal) {
      console.error(
        '[inject-env] Refusing to finish a deployment build without a usable ' +
          'analytics ID. Set it in the Vercel project (Settings → Environment ' +
          'Variables) and redeploy, or set ALLOW_MISSING_ANALYTICS=1 to deploy ' +
          'without analytics on purpose.',
      );
      process.exit(1);
    }
  }

  for (const filePath of targetFiles) {
    const contents = fs.readFileSync(filePath, 'utf8');
    fs.writeFileSync(filePath, substituteHtml(contents, resolved));
  }

  console.log(`[inject-env] Injected environment values into ${targetFiles.length} file(s)`);
}

if (require.main === module) {
  main();
}

module.exports = { resolveValue, substituteHtml, REPLACEMENTS, GA_PLACEHOLDER };

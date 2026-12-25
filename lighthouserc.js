/**
 * Lighthouse CI configuration.
 *
 * Driven by the `lighthouse` job in .github/workflows/build-test.yml, which
 * runs this twice in parallel — once per value of LH_PRESET.
 *
 * WHAT THIS DOES AND DOES NOT MEASURE
 * -----------------------------------
 * This runs against the prerendered static bundle over localhost, which is
 * the same thing Vercel serves (vercel.json points `outputDirectory` at
 * dist/v3.yannislam.org/browser) but with none of the network in between.
 *
 * That means it is a *regression detector for things this repo controls* —
 * bundle size, render-blocking resources, accessibility, SEO, layout
 * stability under throttling. It is NOT a substitute for the field data in
 * https://github.com/AardeYamz/v3.yannislam.org/issues/369. TTFB in particular reads ~0ms here and
 * 1.68s in production; no localhost run will ever reproduce that.
 *
 * The `mobile` preset is the sensitive one and the reason both presets run:
 * on the measured baseline, desktop scored 93 while mobile scored 48 on the
 * same commit, and only mobile reproduced the layout shift that real users
 * actually experience. A desktop-only gate would have reported "all good".
 */

const isDesktop = process.env.LH_PRESET === "desktop";
const PORT = 4200;
const origin = process.env.LH_ORIGIN;

// Trailing slashes are deliberate. http-server 302s /projects -> /projects/,
// and that redirect hop costs a "Avoid multiple page redirects" penalty that
// production does not have, because Vercel serves these as clean URLs.
const paths = ["/", "/projects/", "/projects/highschool/", "/aardeyamz/"];

module.exports = {
  ci: {
    collect: {
      // LH_ORIGIN points a run at a deployed site instead (the weekly
      // production job); otherwise serve the built bundle.
      ...(origin
        ? {}
        : {
            // Not `-s`: LHCI needs the startup banner to detect readiness.
            startServerCommand: `npx http-server dist/v3.yannislam.org/browser -p ${PORT}`,
            startServerReadyPattern: "Available on",
            startServerReadyTimeout: 60000,
          }),
      url: paths.map((p) => `${origin || `http://localhost:${PORT}`}${p}`),
      // Lighthouse on a shared CI runner is noisy; LHCI takes the median of
      // these runs. Do not drop this to 1 to save time — a single run swings
      // several points and turns every PR into a false alarm.
      numberOfRuns: 3,
      settings: {
        // Lighthouse's *default* is mobile (slow 4G + 4x CPU slowdown);
        // 'desktop' opts out of that throttling.
        ...(isDesktop ? { preset: "desktop" } : {}),
        chromeFlags: "--no-sandbox --disable-gpu --disable-dev-shm-usage",
        // Keep storage reset on (the default). This build registers a
        // service worker (ngsw-worker.js); without a reset, runs 2 and 3
        // would be served from its cache and the median would be optimistic.
        disableStorageReset: false,
      },
    },

    assert: {
      assertions: {
        // ------------------------------------------------------ deterministic
        // Byte budgets do not vary with runner load, so these are hard errors:
        // the heaviest route measured on the GitHub runner (2026-12-23: script
        // 772 kB, stylesheet 124 kB, font 508 kB, total 3.34 MB) plus 7-10%.
        // Measure on a runner, not a sandbox with restricted egress: gtag.js
        // fails to load there and goes uncounted.
        "resource-summary:script:size": ["error", { maxNumericValue: 850000 }],
        "resource-summary:stylesheet:size": [
          "error",
          { maxNumericValue: 135000 },
        ],
        "resource-summary:font:size": ["error", { maxNumericValue: 550000 }],
        "resource-summary:total:size": ["error", { maxNumericValue: 3600000 }],

        // ------------------------------------------------------- DOM-derived
        // Also stable run-to-run. Measured: accessibility 0.94-0.99, best
        // practices 0.96, SEO 1.
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "link-name": "error",
        "heading-order": "error",

        // Still failing: the colours come from the shared theme (yl-theme).
        "color-contrast": "warn",

        // Fixed: header.component.html's desktop nav used ngbNav purely for
        // its `.active`/`.nav-link` styling, with no [ngbNavOutlet] panel
        // and no [(activeId)] binding. ngbNavLink still emitted
        // role="tab"/aria-selected/aria-controls regardless, and
        // aria-controls pointed at a "#ngb-nav-0-panel" that was never
        // rendered anywhere — an invalid ID reference, and also a
        // meaningless "active tab" on whichever menu item happened to be
        // first. See docs/changes/ for the write-up. Promoted to 'error' to
        // gate against this regressing.
        "aria-valid-attr-value": "error",

        // ---------------------------------------------------- timing-derived
        // Machine-dependent. Total blocking time measured at most 205 ms on the
        // runner, so it gates with wide headroom. Layout shift gates too: it was
        // about 1.0 on the lazy routes until the router waited for their chunk
        // before hydrating (see app.config.ts). Performance stays a warning.
        "categories:performance": [
          "warn",
          { minScore: isDesktop ? 0.85 : 0.4 },
        ],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.25 }],
        "total-blocking-time": ["error", { maxNumericValue: 600 }],
      },
    },

    upload: {
      target: "filesystem",
      outputDir: "./lhci-report",
      reportFilenamePattern: "%%PATHNAME%%-%%DATETIME%%.%%EXTENSION%%",
    },
  },
};

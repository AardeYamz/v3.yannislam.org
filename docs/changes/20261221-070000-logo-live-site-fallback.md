Date: 2026-12-21 07:00:00

# Take a logo from the live site when its source changes

## Problem

The build checks each organization logo's SHA-256. When a host served other
bytes (Squarespace, for `ariseYouth`), the build failed, although nothing in
the repo had changed.

## Change

`scripts/fetch-logos.js` falls back to
`https://yannislam.org/assets/images/org-logos/<file>`, checked against the
same pin, and logs a warning. The logos are other organizations' copyrighted
files, so they are not committed.

## Limits

A new or re-pinned logo is not live yet, so it must come from its source. If
production stops serving a logo, the source is the only copy left.

Date: 2026-11-29 03:50:22

# Remove the deprecated `whatwg-encoding` dependency

`npm ci` warned that `whatwg-encoding@2.0.0` is deprecated. It came from
`http-server@14.1.1` (the latest release) through
`html-encoding-sniffer@^3.0.0`.

An `overrides` entry in `package.json` moves that nested dependency to
`html-encoding-sniffer@^7.0.0`, which uses `@exodus/bytes`. `http-server`
calls it only as `sniff(bytes, { defaultEncoding })`, which is unchanged.
Version 7 needs Node 22.13+ or 24+; CI runs 24 and 26.

Drop the override once `http-server` ships a release that no longer pulls in
`whatwg-encoding`.

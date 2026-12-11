Date: 2026-12-11 02:29:49

# PR previews move to /pull/N/, the list to /pulls/

The same shape as GitHub's own addresses and the other preview sites. `vercel.json` of the previews project redirects `/`
to `/pulls/` and old `/pr-N/` links to `/pull/N/`.

Builds made before this change have `/pr-N/` as their base href, so their `pr-*` artifacts must be deleted after the merge;
the next previews run rebuilds every open PR.

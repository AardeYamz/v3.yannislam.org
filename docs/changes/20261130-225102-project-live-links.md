Date: 2026-11-30 22:51:02

# Live Site Links On Project Cards

## What changed

- A project card on `/projects` can carry a second link to the running site:
  `live: { url, label }` on a `config.json` entry. The card itself still opens
  the source.
- Portfolio v3 links to https://www.yannislam.org.
- Lam Yan Lik links to https://林恩力.yannislam.org. The `url` is the punycode form; the `label` shows the characters.
- The live link is a sibling of the card's anchor, positioned inside the card
  (links cannot be nested). The hover lift moved from the card to its list item
  so both move together.

## Changed: the live link replaces the badge (2026-11-30 23:29:51)

The live link moved to the card's top right corner, where the "This website" badge was, and shows the full host name
(`www.yannislam.org`). The `badge` field, which only that entry used, is gone. The description still says which card is
this website.

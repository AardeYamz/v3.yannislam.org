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

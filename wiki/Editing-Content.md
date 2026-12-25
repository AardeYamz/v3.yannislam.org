# Editing Content

Nearly everything on the page comes from `src/assets/config.json`. Its shape is typed in `src/app/services/site-config/site-config.model.ts`, but nothing validates the JSON at build time: keep new entries in the same shape as their neighbours and update the model for any new field.

| Key | What it holds |
|---|---|
| `siteMenu` | Nav items: `navTitle`, `siteLocation` (route or `/#anchor`), optional `navNumber` / `navContent` / `scrollSection` |
| `logos` | Map of `{ src, alt }`, referenced by `logoKey` from work, education and volunteering entries. `src` is a path under `assets/images/org-logos/`, which `scripts/fetch-logos.js` fills from the source URL and file name listed for that key in its `SOURCES` map; `logos.json` pins each file's SHA-256. With no `logoKey` or an empty `src`, a placeholder logo is drawn from the organization's name |
| `logoAbout` | Map of `logoKey` to an "about" blurb, shared by every entry with that `logoKey` that has no `about` of its own (e.g. the three Voya roles) |
| `about` | `first` / `last` name, `email`, the `contact` list (each with an `icon` key such as `fa-linkedin` from the icon registry, and a `link`), and the `aardeyamz` name-meaning cards |
| `about.experiences` | `work` and `volunteering`, each a `list` of `organization`, `title`, `timeframe`, `description[]`, `skills[]` (optional `logoKey`, `link`, `about`, `tab`); `education`, a plain array of entries of the same shape; a flat `skills` summary |
| `banner` | `greeting`, `name`, `blurb`, and the `typeSection` strings the typewriter cycles through |
| `footer` | Repo link, "built with" credit, `designCredits` |
| `projects.active`, `projects.previousVersions` | Link cards on `/projects`, each a `list` of `{ title, description, link, icon, image, live? }` (`icon` is a key in the icon registry; `image` is the hover preview, a 560x350 screenshot in `src/assets/images/previews/`; `live` is `{ url, label }`, a link to the running site in the card's top right corner) |
| `projects.college`, `projects.highschool` | Each a `list` of `{ imgs[], title, timeframe, description[], link? }` |
| `ui` | Interface text the templates use, grouped by component (`header`, `banner`, `about`, …): labels, buttons, headings, ARIA text. No user-visible text goes in a template |
| `siteTitle`, `heading`, `subHeading`, `manifest*` | `<title>` and PWA manifest fields |

The Chinese edition is [`src/assets/config.zh.json`](https://github.com/AardeYamz/v3.yannislam.org/blob/main/src/assets/config.zh.json), a
translation with exactly the same keys and list lengths (a unit test checks
this). Edit all the language files together (`config.hk.json` is
[`config.zh.json`](https://github.com/AardeYamz/v3.yannislam.org/blob/main/src/assets/config.zh.json) converted to Traditional characters with
Hong Kong wording, see
[`docs/changes/20261105-120000-hong-kong-edition.md`](https://github.com/AardeYamz/v3.yannislam.org/blob/main/docs/changes/20261105-120000-hong-kong-edition.md)). See
[`docs/changes/20261104-041538-chinese-edition.md`](https://github.com/AardeYamz/v3.yannislam.org/blob/main/docs/changes/20261104-041538-chinese-edition.md).

Image `src` values can be a URL or a path under `src/assets/`. A new social icon must exist in `src/app/icons/icon-registry.ts`. The dev server picks up edits on save.

To update the résumé, edit `resume.md` in [yl-resume](https://github.com/AardeYamz/yl-resume). Its push to `main` publishes the PDF the site links to; nothing changes here.

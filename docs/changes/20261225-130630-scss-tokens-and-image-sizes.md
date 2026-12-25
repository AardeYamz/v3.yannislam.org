Date: 2026-12-25 13:06:30

# Shared SCSS tokens, and sizes for the work history images

Issues #494 to #498 and #500.

- **Breakpoints:** `$Breakpoints` in `src/variables.scss` with the `up`, `down` and `between` mixins replaces every
  hand-written width query. Three widths changed: the banner title's 1000px is now 992px, the About photo's 500px is
  now 480px, and the body text's `30em` is now 480px (the same at the default font size). A query at 1100px went
  with `.namecard-container`, a class nothing used.
- **Easing:** `$EasingSite` and `$EasingAccelerate`. `fade-stagger.directive.ts` keeps its own curve: it is a different
  one, used once, and passed to the Web Animations API.
- **Eyebrow text:** the `mono-eyebrow` mixin.
- **Vendor prefixes and overridden duplicates** are deleted; Autoprefixer still writes `-webkit-backdrop-filter`.
- **Work history scrollbar:** the track uses the `on-surface-variant` role, so it follows the mode. The carousel dots
  went with the carousel (#480).
- **Images:** each logo and project in `config.json` carries its file's pixel size, which becomes the `<img>`'s
  `width` and `height`. `e2e/assets.spec.ts` compares the numbers with the files, so a logo bump that changes a shape
  fails there.

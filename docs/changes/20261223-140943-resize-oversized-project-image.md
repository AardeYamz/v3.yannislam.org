Date: 2026-12-23 14:09:43

# Resize The Oversized Project Image

The one project image over 300 KB (#481) went from 1600 px / 317 KB to
1200 px / 192 KB (JPEG quality 80, progressive).

- New name: `assets/images/projects/IMG_20160311_201710-1200.jpg`, because
  images are cached as immutable. The old file is removed.
- `src/assets/config.json` points at the new name.
- Translated configs on branches that are not merged yet still name the old
  file and need the new path.

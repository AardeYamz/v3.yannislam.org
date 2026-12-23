Date: 2026-12-23 14:00:36

# Code Review Backlog Leftovers

The last items of the code review plan (#367).

- Removed `ngx-owl-carousel-o`: the carousel only rendered for entries with
  more than one image, and there are none (#480).
- Resized the Scientology exhibit photo from 1600px (317 KB) to 1200px
  (189 KB), under a new name because assets are cached as immutable (#481).
- `IconComponent` and `ResumeService` use `input()` and `inject()`, and the
  work-history template uses class bindings instead of `NgClass` (#482).

Switching to `outputMode: "static"` is still open (#483).

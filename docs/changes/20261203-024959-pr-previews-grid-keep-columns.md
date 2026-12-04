Date: 2026-12-03 02:49:59

# PR Previews Grid Keeps Columns Dragged Off It

Dragging a column header off the PR previews table hid the column, with no way to bring it back short of a reload.
`.github/pr-previews/index.html` now sets AG Grid's `suppressDragLeaveHidesColumns`. Columns can still be reordered.

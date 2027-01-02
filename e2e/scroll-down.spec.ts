import { test, expect, gotoAndSettle } from './fixtures';

test('the banner down button scrolls to About', async ({ page }) => {
  await gotoAndSettle(page, '/');
  await page.getByRole('button', { name: 'Scroll to About' }).press('Enter');
  // The heading ends up on screen and clear of the fixed header. Not an exact
  // position: on a phone the typewriter line can wrap while the page scrolls,
  // which moves About by a line.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const header = document
          .querySelector('.main-navbar')!
          .getBoundingClientRect().bottom;
        const title = document
          .querySelector('#about .section-title')!
          .getBoundingClientRect().top;
        return window.scrollY > 0 && title >= header && title < header + 100;
      }),
    )
    .toBe(true);
});

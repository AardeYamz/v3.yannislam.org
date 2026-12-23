import { test, expect, gotoAndSettle } from './fixtures';

test('the banner down button scrolls to About', async ({ page }) => {
  await gotoAndSettle(page, '/');
  await page.getByRole('button', { name: 'Scroll to About' }).press('Enter');
  // Not exactly 0: on a phone the typewriter line can wrap while the page is
  // scrolling, which moves About by a line.
  await expect.poll(() => page.locator('#about').evaluate((el) => el.getBoundingClientRect().top))
    .toBeLessThan(80);
});

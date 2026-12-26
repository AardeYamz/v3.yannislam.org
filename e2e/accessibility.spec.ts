import AxeBuilder from '@axe-core/playwright';
import { test, expect, gotoAndSettle } from './fixtures';

const ROUTES = ['/', '/projects', '/aardeyamz'];
const MODES = ['light', 'dark'] as const;
const STORAGE_KEY = 'yl-theme-mode';

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    for (const mode of MODES) {
      test(`no serious or critical axe findings on ${route} in ${mode} mode`, async ({
        page,
      }) => {
        await page.addInitScript(
          ([key, value]) => localStorage.setItem(key, value),
          [STORAGE_KEY, mode],
        );
        await gotoAndSettle(page, route);
        await expect(page.locator('html')).toHaveAttribute('data-theme', mode);

        const { violations } = await new AxeBuilder({ page })
          // The colours come from yl-theme. Remove this once they pass:
          // https://github.com/AardeYamz/v3.yannislam.org/issues/488
          .disableRules(['color-contrast'])
          .analyze();

        const blocking = violations
          .filter(({ impact }) => impact === 'serious' || impact === 'critical')
          .map(({ id, impact, nodes }) => ({
            id,
            impact,
            targets: nodes.map((node) => node.target.join(' ')),
          }));
        expect(blocking).toEqual([]);
      });
    }
  }
});

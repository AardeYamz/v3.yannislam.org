import { readFileSync } from 'node:fs';
import { test, expect, gotoAndSettle } from './fixtures';

// vercel.json is what sets the policy in production; the local server does not
// read it, so put its CSP on every page here.
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[];
};
const CSP = vercel.headers
  .flatMap((block) => block.headers)
  .find((h) => h.key === 'Content-Security-Policy')!.value;

// The dev server injects its own inline scripts; only the built site counts.
test.skip(!process.env['CI'], 'needs the production build');

for (const path of ['/', '/projects', '/projects/highschool', '/aardeyamz']) {
  test(`${path} has no CSP violations`, async ({ page }) => {
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() !== 'document')
        return route.fallback();
      const response = await route.fetch();
      return route.fulfill({
        response,
        headers: { ...response.headers(), 'content-security-policy': CSP },
      });
    });
    const violations: string[] = [];
    await page.exposeFunction('reportViolation', (violation: string) =>
      violations.push(violation),
    );
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) =>
        (
          window as unknown as { reportViolation(v: string): void }
        ).reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
      );
    });

    await gotoAndSettle(page, path);

    expect(violations).toEqual([]);
  });
}

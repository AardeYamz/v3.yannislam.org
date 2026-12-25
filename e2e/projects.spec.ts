import { test, expect, gotoAndSettle } from './fixtures';
import config from '../src/assets/config.json';

// Routing between /projects and /projects/highschool (and the fact that
// /projects doesn't render the high-school list) is already covered by
// navigation.spec.ts. This file covers what actually renders on each page.
const pages = [
  { path: '/projects', label: 'college', section: config.projects.college },
  {
    path: '/projects/highschool',
    label: 'high school',
    section: config.projects.highschool,
  },
];

test.describe('projects', () => {
  for (const { path, label, section } of pages) {
    test.describe(`${path}`, () => {
      test.beforeEach(async ({ page }) => {
        await gotoAndSettle(page, path);
      });

      test(`renders the ${label} subsection heading and number`, async ({
        page,
      }) => {
        const heading = page
          .locator(`#${section.sectionId} h3.section-title`)
          .first();
        await expect(heading).toContainText(section.navNumber);
        await expect(heading).toContainText(section.headingText);
      });

      test(`renders all ${section.list.length} ${label} entries`, async ({
        page,
      }) => {
        const titles = page.locator(
          `#${section.sectionId} h4.workhistory-title`,
        );
        await expect(titles).toHaveCount(section.list.length);

        for (const project of section.list) {
          await expect(titles.filter({ hasText: project.title })).toHaveCount(
            1,
          );
        }
      });

      test(`every ${label} entry shows a timeframe and at least one description paragraph`, async ({
        page,
      }) => {
        for (const [index, project] of section.list.entries()) {
          const entry = page
            .locator(`#${section.sectionId} .workhistory-box`)
            .nth(index);
          await expect(entry).toContainText(project.timeframe);
          expect(
            await entry.locator('.workhistory-description-box p.mb-1').count(),
          ).toBeGreaterThanOrEqual(1);
        }
      });

      const linked = section.list.filter(
        (project): project is typeof project & { link: string } =>
          'link' in project,
      );

      for (const project of linked) {
        test(`"${project.title}" links out to its source`, async ({ page }) => {
          const link = page.locator(
            `#${section.sectionId} a[href="${project.link}"]`,
          );
          await expect(link).toHaveCount(1);
          await expect(link).toHaveAttribute('target', '_blank');
          // Belt-and-braces against reverse tabnabbing / opener access. Modern
          // browsers imply noopener for target=_blank, but the footer's
          // external links already set it explicitly and these should match.
          await expect(link).toHaveAttribute('rel', /noopener/);
        });
      }
    });
  }
});

test.describe('project link cards', () => {
  const { active, college, previousVersions } = config.projects;

  test.beforeEach(async ({ page }) => {
    await gotoAndSettle(page, '/projects');
  });

  test('active projects come before college projects, previous versions last', async ({
    page,
  }) => {
    const ids = await page
      .locator('app-projects section[id]')
      .evaluateAll((nodes) => nodes.map((n) => n.id));
    expect(ids).toEqual([
      config.projects.sectionId,
      active.sectionId,
      college.sectionId,
      previousVersions.sectionId,
    ]);
  });

  for (const section of [active, previousVersions]) {
    test(`"${section.headingText}" links to each entry with its description`, async ({
      page,
    }) => {
      const cards = page.locator(`#${section.sectionId} a.project-link-card`);
      await expect(cards).toHaveCount(section.list.length);

      for (const [index, project] of section.list.entries()) {
        await expect(cards.nth(index)).toHaveAttribute('href', project.link);
        await expect(cards.nth(index)).toHaveAttribute('rel', /noopener/);
        await expect(cards.nth(index)).toContainText(project.description);
      }
    });
  }

  test('hovering each card previews a screenshot that loads', async ({
    page,
  }) => {
    for (const section of [active, previousVersions]) {
      for (const [index, project] of section.list.entries()) {
        const card = page
          .locator(`#${section.sectionId} a.project-link-card`)
          .nth(index);
        const preview = page.locator('.link-preview-card--visible');
        // Any scroll hides the preview, including the late event from hover()
        // scrolling the card into view, so leave and hover again until it holds.
        await expect(async () => {
          await page.mouse.move(0, 0);
          await card.hover();
          await expect(preview).toContainText(project.title, { timeout: 1000 });
        }).toPass();

        const image = preview.locator('img');
        await expect(image).toHaveAttribute('src', project.image);
        await expect
          .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
          .toBeGreaterThan(0);
      }
    }
  });

  test('links to the live site of each entry that has one', async ({
    page,
  }) => {
    for (const [index, project] of active.list.entries()) {
      const link = page
        .locator(`#${active.sectionId} li`)
        .nth(index)
        .locator('a.project-link-live');
      if (!('live' in project) || !project.live) {
        await expect(link).toHaveCount(0);
        continue;
      }
      await expect(link).toHaveAttribute('href', project.live.url);
      await expect(link).toHaveAttribute('rel', /noopener/);
      await expect(link).toHaveText(project.live.label);
      // On top of the card, not hidden behind it.
      await link.click({ trial: true });
    }
  });
});

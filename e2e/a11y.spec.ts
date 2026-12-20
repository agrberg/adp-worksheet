import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The result stamp fades in over 180ms, and axe samples contrast mid-fade; reduced motion scans the settled state.
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const pageName of ['', 'docs.html']) {
  test(
    `${pageName || 'index.html'} has no automatically detectable accessibility violations`,
    { tag: '@a11y' },
    async ({ page }) => {
      await page.goto(pageName);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).analyze();

      expect(
        violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(' | ')}`),
      ).toEqual([]);
    },
  );
}

test(
  'the calculator with a failing example loaded has no automatically detectable accessibility violations',
  { tag: '@a11y' },
  async ({ page }) => {
    await page.goto('');
    await page.getByLabel('Load an example').selectOption({ label: 'Low participation, no match' });
    await expect(page.getByRole('status').filter({ hasText: 'FAILS' })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(
      violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(' | ')}`),
    ).toEqual([]);
  },
);

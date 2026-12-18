import { expect, test } from '@playwright/test';

for (const pageName of ['', 'docs.html']) {
  test(`${pageName || 'index.html'} loads with a strict content security policy and no outside request`, async ({
    page,
  }) => {
    const origins = new Set<string>();
    const violations: string[] = [];
    page.on('request', (request) => origins.add(new URL(request.url()).origin));
    page.on('console', (message) => {
      if (/content security policy/i.test(message.text())) violations.push(message.text());
    });

    await page.goto(pageName);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
      'content',
      /default-src 'self'/,
    );
    expect(violations).toEqual([]);
    expect([...origins]).toEqual([new URL(page.url()).origin]);
  });
}

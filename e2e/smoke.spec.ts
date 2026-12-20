import { expect, test, type Locator } from '@playwright/test';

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

test('a failing preset shows FAILS, a field link opens its instructions at the real base path, and Part V shows a status', async ({
  page,
}) => {
  await page.goto('');
  await page.getByLabel('Load an example').selectOption({ label: 'Low participation, no match' });
  await expect(page.getByRole('status').filter({ hasText: 'FAILS' })).toBeVisible();

  const link = page.getByRole('link', { name: /More →/ }).first();
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^\/adp-worksheet\/docs\.html#[a-z0-9-]+$/);

  await link.click();
  await expect(page).toHaveURL(/\/adp-worksheet\/docs\.html#[a-z0-9-]+$/);
  const anchor = new URL(page.url()).hash.slice(1);
  await expect(page.locator(`[id="${anchor}"]`)).toBeInViewport();

  await page.goBack();
  await expect(page).toHaveURL(/\/adp-worksheet\/(index\.html)?(#.*)?$/);

  await page.getByLabel('Your pay', { exact: true }).fill('120000');
  await expect(page.locator('[aria-live="polite"]').filter({ hasText: /HCE|NHCE/ })).toBeVisible();
  expect(page.url()).not.toContain('120000');
});

test('the keyboard reaches every control with a visible focus ring, and Escape closes a help popover', async ({
  page,
}) => {
  await page.goto('');
  await page.getByRole('heading', { level: 1 }).waitFor();

  for (let step = 0; step < 40; step++) {
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    if ((await focused.count()) === 0) continue;
    await expect(focused, `tab stop ${step + 1}`).not.toHaveCSS('outline-style', 'none');
  }

  const trigger = page.locator('thead .help-term').first();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('the docs page shows a sticky table of contents on a wide screen, and a bad hash does not blank the page', async ({
  page,
}) => {
  await page.goto('docs.html#%');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const contents = page.getByRole('navigation', { name: 'Contents' });
  await expect(contents).toBeVisible();
  await expect(contents).toHaveCSS('position', 'sticky');
});

test('the Earnings input is as tall as the dropdowns beside it in Part I', async ({ page }) => {
  await page.goto('');
  const heights = await page
    .locator('.field-grid--settings')
    .locator('select, input:not([type="checkbox"])')
    .evaluateAll((controls) => controls.map((control) => control.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThanOrEqual(3);
  expect(new Set(heights.map((height) => Math.round(height))).size).toBe(1);
});

test('choosing an example does not move the tabs, so the page stays put when you edit', async ({ page }) => {
  await page.goto('');
  const tabs = page.getByRole('tablist');
  const before = (await tabs.boundingBox())?.y;
  await page.getByLabel('Load an example').selectOption({ label: 'Low participation, no match' });
  await expect(page.locator('.preset-menu .field__hint')).toBeVisible();
  expect((await tabs.boundingBox())?.y).toBe(before);
  await page.locator('.cohort-table tbody tr').first().locator('input').nth(1).fill('41');
  await expect(page.locator('.preset-menu .field__hint')).toBeHidden();
  expect((await tabs.boundingBox())?.y).toBe(before);
});

test('the status and the tax illustration sit side by side, and the page does not change height when the refund goes away', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('');
  await page.getByLabel('Load an example').selectOption({ label: 'Low participation, no match' });
  await page.getByLabel('Your pay', { exact: true }).fill('250000');
  await page.getByLabel('Your deferral', { exact: true }).fill('24500');
  await expect(page.getByRole('heading', { name: 'Tax illustration' })).toBeVisible();

  const halves = page.locator('.result-split__half');
  const pageBox = async (half: Locator) => {
    const box = (await half.boundingBox())!;
    const scrollY = (await page.evaluate('window.scrollY')) as number;
    return { ...box, y: box.y + scrollY };
  };
  const [status, tax] = [halves.nth(0), halves.nth(1)];
  const withRefund = { status: await pageBox(status), tax: await pageBox(tax) };
  expect(withRefund.tax.y).toBe(withRefund.status.y);
  expect(withRefund.tax.x).toBeGreaterThan(withRefund.status.x + withRefund.status.width - 1);

  await page.getByLabel('Hired this year?').check();
  await expect(page.getByRole('heading', { name: 'Tax illustration' })).toHaveCount(0);
  const withoutRefund = { status: await pageBox(status), tax: await pageBox(tax) };
  expect(withoutRefund.tax.height).toBe(withRefund.tax.height);

  await page.setViewportSize({ width: 600, height: 900 });
  // One evaluation reads both boxes at the same scroll position, since the resize can move the page between two reads.
  const gap = (await page.evaluate(
    `(() => { const [a, b] = document.querySelectorAll('.result-split__half'); return b.getBoundingClientRect().top - a.getBoundingClientRect().bottom; })()`,
  )) as number;
  expect(gap).toBeGreaterThanOrEqual(0);
});

for (const pageName of ['', 'docs.html']) {
  test(`${pageName || 'index.html'} applies a saved theme from the toggle's key, and ignores another key`, async ({
    page,
  }) => {
    const theme = () => page.evaluate('document.documentElement.dataset.theme ?? ""');
    await page.addInitScript(() => localStorage.setItem('adp-worksheet:theme:v1', 'dark'));
    await page.goto(pageName);
    expect(await theme()).toBe('');

    const saved = await page.context().newPage();
    await saved.addInitScript(() => localStorage.setItem('ledger-theme:theme:v1', 'dark'));
    await saved.goto(pageName);
    expect(await saved.evaluate('document.documentElement.dataset.theme')).toBe('dark');
    await saved.getByRole('button', { name: 'Light mode' }).click();
    expect(await saved.evaluate('localStorage.getItem("ledger-theme:theme:v1")')).toBe('light');
  });
}

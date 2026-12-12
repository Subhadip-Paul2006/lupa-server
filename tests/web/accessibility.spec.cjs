const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const probe = { id: 'watch-1', app: 'orders', class: 'demo.OrderService', kind: 'line', line: 2, endLine: 0, createdBy: 'reviewer', hits: 0, status: 'ACTIVE', agents: [{ status: 'INSTALLED' }], expiresAt: '2099-01-01T00:00:00Z' };
const source = { found: true, connected: true, file: 'OrderService.java', lines: ['class OrderService {', '  int total() {', '    return 42;', '  }', '}'] };
const outline = { methods: [{ name: 'total', line: 2, end: 4, params: [] }] };
const request = { id: 'request.1', method: 'GET', path: '/orders', time: '2026-12-13T10:00:00Z', host: 'localhost', status: 200, ms: 20, headers: {}, logs: [{ time: '2026-12-13T10:00:00Z', level: 'INFO', text: 'Order loaded' }] };

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const responses = {
      '/session': route.request().method() === 'POST' ? { token: 'test-token' } : { firstAccountNeeded: false },
      '/me': { name: 'reviewer', write: true, allApplications: true, apps: [] },
      '/apps': [{ app: 'orders', agents: [{ online: true, agent: 'one', host: 'localhost', pid: 123 }] }],
      '/probes': [probe], '/classes': ['demo.OrderService'], '/source': source, '/describe': outline,
      '/audit': [], '/people': [], '/settings/masking': { names: [], bodyNames: [], showOnly: [], shapes: {}, defaults: { names: [], bodyNames: [], shapes: {} } },
      '/requests': [request], '/requests/request.1': request,
      '/requests/settings': { capturing: true, count: 1, days: 5 },
      '/replay/targets': [], '/requests/queries': [],
      '/discover': { processes: [], hosts: [], server: 'http://127.0.0.1:7400', key: 'test-key' },
    };
    if (url.pathname in responses) { await route.fulfill({ json: responses[url.pathname] }); }
    else { await route.continue(); }
  });
  await page.goto('/');
});
test.afterEach(async ({ page }) => {
  await expect(page.locator('#status')).toHaveText('');
});
async function signIn(page) {
  await page.getByLabel('Name', { exact: true }).fill('reviewer');
  await page.getByLabel('Password', { exact: true }).fill('password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.locator('#screen')).toBeVisible();
}
async function audit(page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
}
test('sign-in and home meet automated WCAG AA checks', async ({ page }) => {
  await audit(page);
  await signIn(page);
  await audit(page);
});
test('keyboard opens a watch, selects and extends source lines, and keeps focus on redraw', async ({ page }) => {
  await signIn(page);
  const watch = page.locator('.wcard .watch-link');
  await watch.focus();
  await page.keyboard.press('Enter');
  const line = page.locator('[data-focus-key="line-2"]');
  await expect(line).toBeVisible();
  await line.focus();
  await page.keyboard.press('Space');
  await expect(line).toBeFocused();
  await expect(line).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(page.locator('[data-focus-key="line-3"]')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Watch these lines, 2–3', exact: true })).toBeVisible();
  await page.evaluate(() => paint(true));
  await expect(page.locator('[data-focus-key="line-3"]')).toBeFocused();
  await audit(page);
});
test('drawer contains keyboard focus and restores its opener', async ({ page }) => {
  await signIn(page);
  const opener = page.getByRole('button', { name: 'Instances and history', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
  await expect(page.locator('#view')).toHaveAttribute('inert', '');
  await page.getByRole('button', { name: 'Sign out', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Instances', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeFocused();
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(page.locator('#view')).not.toHaveAttribute('inert', '');
});
test('all watches exposes a keyboard action and settings exposes toggle state', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => go({ name: 'all' }));
  await audit(page);
  const watch = page.locator('.arow .watch-link');
  await watch.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.codebox')).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('button', { name: 'What is hidden', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await audit(page);
  await page.getByRole('button', { name: 'People', exact: true }).click();
  await audit(page);
});
test('requests and detail controls work with the keyboard and expose log search', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Requests', exact: true }).click();
  const row = page.locator('button.rrow');
  await expect(row).toBeVisible();
  await audit(page);
  await row.focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'GET /orders', exact: true })).toBeVisible();
  await audit(page);
  const logs = page.getByRole('button', { name: 'Logs 1', exact: true });
  await logs.focus();
  await page.keyboard.press('Enter');
  await expect(logs).toBeFocused();
  await expect(page.getByRole('searchbox', { name: 'Search these log lines' })).toBeVisible();
  await audit(page);
});
test('search results can be reached and dismissed without losing input focus', async ({ page }) => {
  await signIn(page);
  const input = page.getByRole('textbox', { name: 'Search a class or a method', exact: true });
  await input.fill('Order');
  const result = page.getByRole('region', { name: 'Class search results' }).getByRole('button');
  await expect(result).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(result).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(input).toBeFocused();
  await expect(result).toBeHidden();
});
test('connection form and variable disclosures expose keyboard controls and state', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: '+ Connect', exact: true }).click();
  await expect(page.getByText('Looking for running programs…', { exact: true })).toBeHidden();
  await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toBeVisible();
  await audit(page);
  await page.evaluate(() => {
    $('view').replaceChildren(treeNode('test/value', 'order', 'Order{total=42}', 0));
  });
  const disclosure = page.locator('.thead');
  await expect(disclosure).toHaveAttribute('aria-expanded', 'true');
  await disclosure.focus();
  await page.keyboard.press('Space');
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.tbody')).toBeHidden();
});

import { expect, test } from '@playwright/test';

// These failures are simulated on purpose, so the demo gives the same result every time.
const run = Number(process.env.DEMO_RUN ?? 1);

test.describe('Demo shop', () => {
  test('stable: shows the title', async ({ page }) => {
    await page.setContent('<h1>Shop</h1>');
    await expect(page.getByRole('heading', { name: 'Shop' })).toBeVisible();
  });

  test('flaky: slow button passes only on retry', async ({ page }, testInfo) => {
    const delay = testInfo.retry === 0 ? 3000 : 0;
    await page.setContent(`<script>setTimeout(() => document.body.innerHTML = '<button>Pay</button>', ${delay})</script>`);
    await page.getByRole('button', { name: 'Pay' }).click({ timeout: 800 });
  });

  test('flaky: duplicate button in run 2', async ({ page }) => {
    await page.setContent('<button>Save</button>'.repeat(run === 2 ? 2 : 1));
    await page.getByRole('button', { name: 'Save' }).click();
  });

  test('flaky: leftover cart item in run 3', async ({ page }) => {
    await page.setContent(`<p data-testid="count">${run === 3 ? 2 : 1}</p>`);
    await expect(page.getByTestId('count')).toHaveText('1', { timeout: 500 });
  });

  test('broken: wrong total in every run', async ({ page }) => {
    await page.setContent('<p data-testid="total">90</p>');
    await expect(page.getByTestId('total')).toHaveText('100', { timeout: 500 });
  });
});

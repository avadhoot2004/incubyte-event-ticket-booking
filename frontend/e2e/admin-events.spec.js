import { test, expect } from '@playwright/test';
import { E2E_ADMIN, futureISTDateTimeLocal } from './e2eConfig.js';

test.describe('E2E — Admin Event CRUD', () => {
  test('allows admin to create, edit, persist, and soft-delete an event', async ({ page }) => {
    const suffix = Date.now();
    const eventCode = `E2E-CRUD-${suffix}`;
    const initialName = `E2E Summit ${suffix}`;
    const updatedName = `E2E Summit Updated ${suffix}`;

    // 1. Login as E2E Admin
    await page.goto('/login');
    await page.getByLabel('Email').fill(E2E_ADMIN.email);
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/$/);

    // 2. Navigate to Admin Dashboard and create event
    await page.getByRole('link', { name: 'Admin' }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByLabel('Event Code').fill(eventCode);
    await page.getByLabel('Event Name').fill(initialName);
    await page.getByLabel('Venue').fill('Bengaluru Convention Hall');
    await page.getByLabel('Category').selectOption('conference');
    await page.getByLabel('Date & Time (IST)').fill(futureISTDateTimeLocal(10));
    await page.getByLabel('Ticket Price (₹)').fill('450');
    await page.getByLabel('Seats Available').fill('25');
    await page.getByRole('button', { name: 'Create Event' }).click();

    const adminCard = page.locator('article', { hasText: eventCode });
    await expect(adminCard).toBeVisible();
    await expect(adminCard).toContainText(initialName);

    // 3. Edit the event and verify persistence across reload
    await adminCard.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByLabel('Seats Available')).toHaveCount(0);
    await page.getByLabel('Event Name').fill(updatedName);
    await page.getByRole('button', { name: 'Update Event' }).click();

    await expect(adminCard).toContainText(updatedName);
    await page.reload();
    await expect(page.locator('article', { hasText: eventCode })).toContainText(updatedName);

    // 4. Verify updated event is visible on HomePage
    await page.getByRole('link', { name: 'Events' }).click();
    await expect(page.locator('article', { hasText: updatedName })).toBeVisible();

    // 5. Return to Admin Dashboard and delete the disposable event
    await page.getByRole('link', { name: 'Admin' }).click();
    await page.locator('article', { hasText: eventCode }).getByRole('button', { name: 'Delete' }).click();
    await expect(page.locator('article', { hasText: eventCode })).toHaveCount(0);

    await page.getByRole('link', { name: 'Events' }).click();
    await expect(page.locator('article', { hasText: eventCode })).toHaveCount(0);
  });
});

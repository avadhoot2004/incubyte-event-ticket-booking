import { test, expect } from '@playwright/test';
import { E2E_ADMIN } from './e2eConfig.js';

test.describe('E2E — Authentication and RBAC', () => {
  test('enforces protected routes, customer registration RBAC, and admin access', async ({ page }) => {
    const uniqueEmail = `e2e.customer.${Date.now()}@example.com`;

    // 1. Unauthenticated user visiting / is redirected to /login
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();

    // 2. Register a new standard user
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Register' })
      .click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByLabel('Full Name').fill('E2E Customer');
    await page.getByLabel('Email').fill(uniqueEmail);
    await page.getByLabel('Password', { exact: true }).fill('CustomerPass123!');
    await page.getByLabel('Confirm Password').fill('CustomerPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'TDD Kata: Event Ticket Booking System' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0);

    // 3. Standard user cannot access /admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);

    // 4. Logout and sign in as seeded E2E Admin
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email').fill(E2E_ADMIN.email);
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: 'Admin' })).toBeVisible();

    await page.getByRole('link', { name: 'Admin' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
  });
});

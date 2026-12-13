import { test, expect } from '@playwright/test';
import { E2E_ADMIN, futureISTDateTimeLocal } from './e2eConfig.js';

test.describe('E2E — Customer Booking, Cancellation & Seat Restoration', () => {
  test('deducts seats on booking, persists in MongoDB, and restores seats on cancellation', async ({ page }) => {
    const suffix = Date.now();
    const eventCode = `E2E-BOOK-${suffix}`;
    const eventName = `E2E Concert ${suffix}`;
    const customerEmail = `e2e.booker.${suffix}@example.com`;

    // 1. Admin creates an upcoming event with 10 seats
    await page.goto('/login');
    await page.getByLabel('Email').fill(E2E_ADMIN.email);
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('link', { name: 'Admin' }).click();
    await page.getByLabel('Event Code').fill(eventCode);
    await page.getByLabel('Event Name').fill(eventName);
    await page.getByLabel('Venue').fill('Ahmedabad Arena');
    await page.getByLabel('Category').selectOption('concert');
    await page.getByLabel('Date & Time (IST)').fill(futureISTDateTimeLocal(14));
    await page.getByLabel('Ticket Price (₹)').fill('500');
    await page.getByLabel('Seats Available').fill('10');
    await page.getByRole('button', { name: 'Create Event' }).click();
    await expect(page.locator('article', { hasText: eventCode })).toBeVisible();

    await page.getByRole('button', { name: 'Logout' }).click();

    // 2. Customer registers and navigates to event details
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Register' })
      .click();
    await page.getByLabel('Full Name').fill('E2E Booker');
    await page.getByLabel('Email').fill(customerEmail);
    await page.getByLabel('Password', { exact: true }).fill('CustomerPass123!');
    await page.getByLabel('Confirm Password').fill('CustomerPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/$/);

    const eventCard = page.locator('article', { hasText: eventCode });
    await expect(eventCard).toContainText('10 seats available');
    await eventCard.getByRole('link', { name: 'View Details' }).click();
    await expect(page).toHaveURL(/\/events\/.+/);

    // 3. Customer books 2 tickets and verifies seat deduction persists across reload
    await page.getByLabel('Number of Tickets').fill('2');
    await page.getByRole('button', { name: 'Book Tickets' }).click();

    await expect(page.getByRole('heading', { name: 'Booking Summary' })).toBeVisible();
    await expect(page.locator('dd', { hasText: 'confirmed' })).toBeVisible();
    await expect(page.locator('dt:has-text("Available Seats") + dd')).toHaveText('8');

    await page.reload();
    await expect(page.locator('dt:has-text("Available Seats") + dd')).toHaveText('8');

    // 4. Customer opens My Bookings and cancels the booking
    await page.getByRole('link', { name: 'My Bookings' }).click();
    await expect(page).toHaveURL(/\/my-bookings$/);

    const bookingCard = page.locator('article', { hasText: eventCode });
    await expect(bookingCard).toContainText('confirmed');
    await bookingCard.getByRole('button', { name: 'Cancel Booking' }).click();

    await expect(bookingCard).toContainText('cancelled');
    await expect(bookingCard.getByRole('button', { name: 'Cancel Booking' })).toHaveCount(0);

    // 5. Verify seats are restored to 10 on HomePage and EventDetailsPage
    await page.getByRole('link', { name: 'Events' }).click();
    const refreshedCard = page.locator('article', { hasText: eventCode });
    await expect(refreshedCard).toContainText('10 seats available');
    await refreshedCard.getByRole('link', { name: 'View Details' }).click();
    await expect(page.locator('dt:has-text("Available Seats") + dd')).toHaveText('10');
  });
});

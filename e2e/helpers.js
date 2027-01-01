import crypto from 'node:crypto';
import { test as base, expect } from '@playwright/test';

export { expect };
export const PASSWORD = 'a-password-for-tests';

const address = () => `10.${[1, 2, 3].map(() => crypto.randomInt(1, 255)).join('.')}`;

export const test = base.extend({
    // eslint-disable-next-line no-empty-pattern
    extraHTTPHeaders: async ({}, use) => use({ 'x-real-ip': address() }),
    // Every test also fails on an error in the page, including anything the security rules block.
    page: async ({ page }, use) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text().slice(0, 300));
        });
        await use(page);
        expect(errors).toEqual([]);
    },
});

export const signIn = async (page, email, path = '/login') => {
    await page.goto(path);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(path === '/login' ? /\/home/ : /\/team$/);
};

// Signs up through the form. The account opens with ₹1,000.
export const signUp = async (page, fullname) => {
    const contact = `9${crypto.randomInt(1e8, 1e9)}`;
    await page.goto('/signup');
    await page.getByLabel('Full name').fill(fullname);
    await page.getByLabel('Mobile number').fill(contact);
    await page.getByLabel('Email').fill(`${contact}@example.com`);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.locator('form').getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/home/);
    const { user } = await (await page.request.get('/api/user/me')).json();
    return user;
};

export const balanceOf = async (page) => (await (await page.request.get('/api/user/me')).json()).user.balance / 100;

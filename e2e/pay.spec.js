import { balanceOf, expect, signUp, test } from './helpers.js';

const other = async (browser, baseURL, name) => {
    const context = await browser.newContext({ baseURL, extraHTTPHeaders: { 'x-real-ip': `10.9.9.${Math.ceil(Math.random() * 250)}` } });
    const page = await context.newPage();
    return { page, user: await signUp(page, name) };
};

const payByAccount = async (page, user, amount) => {
    await page.goto('/send');
    await page.getByText('Bank', { exact: true }).click();
    await page.getByLabel('Account number').fill(user.account_number);
    await page.getByLabel('Amount in rupees').fill(String(amount));
    await page.getByRole('button', { name: `Pay ₹${amount}` }).click();
};

test('a payment reaches the other person, and a mistake comes straight back', async ({ page, browser, baseURL }) => {
    const friend = await other(browser, baseURL, 'Zoya Khan');
    await signUp(page, 'Arjun Pillai');
    await payByAccount(page, friend.user, 250);
    await expect(page.getByText('₹250 sent to Zoya')).toBeVisible();
    expect([await balanceOf(page), await balanceOf(friend.page)]).toEqual([750, 1250]);

    // A first payment to a stranger, noticed at once, is the clearest mistake there is.
    await page.getByRole('button', { name: 'Take it back' }).click();
    await page.getByRole('button', { name: 'Get ₹250 back' }).click();
    await expect(page.getByRole('heading', { name: '₹250 is back with you' })).toBeVisible();
    expect([await balanceOf(page), await balanceOf(friend.page)]).toEqual([1000, 1000]);
    await friend.page.context().close();
});

test('a repeated payment is questioned, held, and can be cancelled', async ({ page, browser, baseURL }) => {
    const friend = await other(browser, baseURL, 'Vikram Bose');
    await signUp(page, 'Leela Thomas');
    await payByAccount(page, friend.user, 100);
    await expect(page.getByText('₹100 sent to Vikram')).toBeVisible();
    await payByAccount(page, friend.user, 100);
    await expect(page.getByRole('dialog')).toContainText('Is this a second payment?');
    await page.getByRole('dialog').getByRole('button', { name: /send|pay/i }).first().click();
    await page.getByRole('button', { name: 'Cancel this payment' }).click();
    await expect(page.getByRole('heading', { name: 'You cancelled this in time' })).toBeVisible();
    expect([await balanceOf(page), await balanceOf(friend.page)]).toEqual([900, 1100]);
    await friend.page.context().close();
});

test('nobody can send more than they have', async ({ page, browser, baseURL }) => {
    const friend = await other(browser, baseURL, 'Omar Sheikh');
    await signUp(page, 'Isha Jain');
    await page.goto('/send');
    await page.getByText('Bank', { exact: true }).click();
    await page.getByLabel('Account number').fill(friend.user.account_number);
    await page.getByLabel('Amount in rupees').fill('1500');
    await expect(page.getByText("That's more than your ₹1,000 balance")).toBeVisible();
    const refused = await page.request.post('/api/transaction/create', { data: { receiver: friend.user.id, amount: 150000, mode: 'contact', clientKey: 'too-much-money' } });
    expect(refused.ok()).toBe(false);
    expect(await balanceOf(page)).toBe(1000);
    await friend.page.context().close();
});

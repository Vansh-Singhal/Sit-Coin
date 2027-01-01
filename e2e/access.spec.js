import { expect, signIn, signUp, test } from './helpers.js';

test('private pages ask for sign-in', async ({ page }) => {
    for (const path of ['/home', '/history', '/you']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/(login)?$/);
    }
    await page.goto('/team');
    await expect(page).toHaveURL(/\/team\/login$/);
});

test('people and the team can only reach their own side', async ({ page, browser, baseURL }) => {
    await signUp(page, 'Neel Joshi');
    for (const path of ['/api/admin/reversals', '/api/admin/users', '/api/admin/summary']) expect((await page.request.get(path)).status()).toBe(403);

    const context = await browser.newContext({ baseURL });
    const team = await context.newPage();
    await signIn(team, 'team@payfikar.in', '/team/login');
    expect((await team.request.get('/api/transaction/get/all')).status()).toBe(401);
    const [{ id }] = (await (await team.request.get('/api/admin/reversals')).json()).reversals;
    expect((await page.request.post(`/api/reversal/${id}/withdraw`)).ok()).toBe(false);
    await context.close();
});

test('the team sees both sides of a request', async ({ page }) => {
    await signIn(page, 'team@payfikar.in', '/team/login');
    await page.getByText('Ishaan Kulkarni').first().click();
    await expect(page.getByText('This was for another Sneha, my landlord')).toBeVisible();
    await expect(page.getByText('They signed up for my weekend workshop')).toBeVisible();
});

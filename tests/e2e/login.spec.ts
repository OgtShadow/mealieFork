import { test, expect, Page } from '@playwright/test';

async function signIn(page: Page, username: string, password: string) {
    await page.goto('/login');
    await page.getByLabel('Email or Username', { exact: true }).fill(username);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

const openAccount = (page: Page, name: string) => page.getByRole('button', { name: `Account: ${name}` }).click();

test('password login', async ({ page }) => {
    await signIn(page, 'changeme@example.com', 'MyPassword');
    await page.getByRole('link', { name: 'Skip for now' }).click();
    await expect(page).toHaveURL(/\/g\/home/);
    await openAccount(page, 'Change Me');
    await expect(page.getByRole('menuitem', { name: 'Administration' })).toBeVisible();
});

test('login with a wrong password', async ({ page }) => {
    await signIn(page, 'nobody@example.com', 'wrong');
    await expect(page.getByText('Wrong user name or password. Try again.')).toBeVisible();
});

test('ldap login', async ({ page }) => {
    await signIn(page, 'bender', 'bender');
    await expect(page).toHaveURL(/\/g\/home/);
    await openAccount(page, 'Bender Bending Rodríguez');
    await expect(page.getByRole('menuitem', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Administration' })).not.toBeVisible();
});

test('ldap admin login', async ({ page }) => {
    await signIn(page, 'professor', 'professor');
    await expect(page).toHaveURL(/\/g\/home/);
    await openAccount(page, 'Hubert J. Farnsworth');
    await expect(page.getByRole('menuitem', { name: 'Administration' })).toBeVisible();
});

async function signInWithService(page: Page, username: string, name: string, groups: string[]) {
    await page.getByRole('button', { name: 'Sign in with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify({
        sub: username, email: `${username}@example.com`, email_verified: true, preferred_username: username, name, groups,
    }));
    await page.getByRole('button', { name: 'Sign-in' }).click();
}

test('oidc login opens the page that the user wanted', async ({ page }) => {
    await page.goto('/shopping-lists');
    await signInWithService(page, 'testUser', 'Test User', ['user']);
    await expect(page).toHaveURL(/\/shopping-lists/);
    await openAccount(page, 'Test User');
    await expect(page.getByRole('menuitem', { name: 'Administration' })).not.toBeVisible();
});

test('oidc login with a user outside the group', async ({ page }) => {
    await page.goto('/login');
    await signInWithService(page, 'testUserNoGroup', 'Test User No Group', []);
    await expect(page.getByText('This account has no access.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in with OAuth' })).toBeVisible();
});

test('oidc login again after a sign-out', async ({ page }) => {
    await page.goto('/login');
    await signInWithService(page, 'testUser2', 'Test User 2', ['user']);
    await openAccount(page, 'Test User 2');
    await page.getByRole('menuitem', { name: 'Logout' }).click();
    await signInWithService(page, 'testUser2', 'Test User 2', ['user']);
    await expect(page.getByRole('button', { name: 'Account: Test User 2' })).toBeVisible();
});

test('oidc admin login', async ({ page }) => {
    await page.goto('/login');
    await signInWithService(page, 'oidcAdmin', 'OIDC Admin', ['user', 'admin']);
    // Only while nobody has finished the first setup
    await page.getByRole('link', { name: 'Skip for now' }).or(page.getByRole('button', { name: 'Account: OIDC Admin' })).first().waitFor();
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible();
});

test('without "remember me" the oidc session ends with the browser', async ({ page, context }) => {
    const lifetime = async () => (await context.cookies()).find(({ name }) => name === 'mealie.access_token')?.expires;
    await page.goto('/login');
    await page.getByRole('checkbox', { name: 'Remember Me' }).uncheck();
    await signInWithService(page, 'testUser', 'Test User', ['user']);
    await expect(page.getByRole('button', { name: 'Account: Test User' })).toBeVisible();
    expect(await lifetime()).toBe(-1);
});

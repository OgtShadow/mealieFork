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

// The React app has no OIDC login yet. These tests still describe the old pages: adapt them together with that login.
test.fixme('oidc initial login', async ({ page }) => {
    const username = "testUser"
    const name = "Test User"
    const claims = {
        "sub": username,
        "email": `${username}@example.com`,
        "email_verified": true,
        "preferred_username": username,
        "name": name,
        "groups": ["user"]
    }

    await page.goto('/login');
    await page.getByRole('button', { name: 'Login with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify(claims));
    await page.getByRole('button', { name: 'Sign-in' }).click();
    await expect(page).toHaveURL(/\/g\/home/);
    await expect(page.getByRole('navigation')).toContainText(name);
    await page.getByText('Settings', { exact: true }).click();
    await expect(page.getByText('Admin Settings')).not.toBeVisible();
});

test.fixme('oidc login with user not in propery group', async ({ page }) => {
    const username = "testUserNoGroup"
    const name = "Test User No Group"
    const claims = {
        "sub": username,
        "email": `${username}@example.com`,
        "email_verified": true,
        "preferred_username": username,
        "name": name,
        "groups": []
    }

    await page.goto('/login');
    await page.getByRole('button', { name: 'Login with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify(claims));
    await page.getByRole('button', { name: 'Sign-in' }).click();
    await expect(page).toHaveURL(/\/login\?direct=1/);
    await expect(page.getByRole('button', { name: 'Login with OAuth' })).toBeVisible()
});

test.fixme('oidc sequential login', async ({ page }) => {
    const username = "testUser2"
    const name = "Test User 2"
    const claims = {
        "sub": username,
        "email": `${username}@example.com`,
        "email_verified": true,
        "preferred_username": username,
        "name": name,
        "groups": ["user"]
    }

    await page.goto('/login');
    await page.getByRole('button', { name: 'Login with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify(claims));
    await page.getByRole('button', { name: 'Sign-in' }).click();
    await expect(page).toHaveURL(/\/g\/home/, { timeout: 15000 });
    await expect(page.getByRole('navigation')).toContainText(name);
    await page.getByRole('button', { name: 'Logout' }).click();

    await expect(page).toHaveURL(/\/login\?direct=1/);
    await page.getByRole('button', { name: 'Login with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify(claims));
    await page.getByRole('button', { name: 'Sign-in' }).click();
    await expect(page.getByRole('navigation')).toContainText(name, { timeout: 15000 });
});

test.fixme('settings page verify oidc', async ({ page }) => {
    const username = "oidcUser"
    const name = "OIDC User"
    const claims = {
        "sub": username,
        "email": `${username}@example.com`,
        "email_verified": true,
        "preferred_username": username,
        "name": name,
        "groups": ["user"]
    }

    await page.goto('/login');
    await page.getByRole('button', { name: 'Login with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify(claims));
    await page.getByRole('button', { name: 'Sign-in' }).click();
    await expect(page.getByRole('navigation')).toContainText(name);
    await page.getByRole('button', { name: 'Logout' }).click();

    await expect(page).toHaveURL(/\/login\?direct=1/);
    await page.getByLabel('Email or Username').click();
    await page.getByLabel('Email or Username').fill('changeme@example.com');
    await page.getByLabel('Password', { exact: true }).click();
    await page.getByLabel('Password', { exact: true }).fill('MyPassword');
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    // skip admin setup page
    await expect(page).toHaveURL(/\/admin\/setup/, { timeout: 15000 });
    await page.getByRole('link', { name: "I'm already set up, just bring me to the homepage" }).click();
    await expect(page).toHaveURL(/\/g\/home/);
    // validate user settings
    await page.goto('/admin/manage/users');
    await page.getByRole('cell', { name: username, exact: true }).click();
    await expect(page.getByText('Administrator')).toBeVisible();
});

test.fixme('oidc admin user', async ({ page }) => {
    const username = "oidcAdmin"
    const name = "OIDC Admin"
    const claims = {
        "sub": username,
        "email": `${username}@example.com`,
        "email_verified": true,
        "preferred_username": username,
        "name": name,
        "groups": ["user", "admin"]
    }

    await page.goto('/login');
    await page.getByRole('button', { name: 'Login with OAuth' }).click();
    await page.getByPlaceholder('Enter any user/subject').fill(username);
    await page.getByPlaceholder('Optional claims JSON value,').fill(JSON.stringify(claims));
    await page.getByRole('button', { name: 'Sign-in' }).click();
    // skip admin setup page
    await expect(page).toHaveURL(/\/admin\/setup/, { timeout: 15000 });
    await page.getByRole('link', { name: "I'm already set up, just bring me to the homepage" }).click();
    await expect(page.getByRole('navigation')).toContainText(name);
    await page.getByText('Settings', { exact: true }).click();
    await expect(page.getByText('Admin Settings')).toBeVisible();
});

import { test, expect } from '@playwright/test';

// The main paths of the app, on a phone: find a recipe, shop for it, and keep shopping without a connection
test.use({ viewport: { width: 390, height: 844 } });

test('a recipe goes to the shopping list, which also works offline', async ({ page, context, browserName }) => {
    const login = await page.request.post('/api/auth/token', { form: { username: 'changeme@example.com', password: 'MyPassword' } });
    expect(login.ok()).toBeTruthy();

    const id = Date.now();
    const recipe = `E2E soup ${id}`;
    const ingredient = `carrot ${id}`;
    const slug = await (await page.request.post('/api/recipes', { data: { name: recipe } })).json();
    await page.request.patch(`/api/recipes/${slug}`, { data: { recipeIngredient: [{ note: ingredient }] } });
    const list = await (await page.request.post('/api/households/shopping/lists', { data: { name: `E2E list ${id}` } })).json();

    try {
        await test.step('find the recipe', async () => {
            await page.goto('/g/home');
            await page.getByRole('searchbox').fill(recipe);
            await page.getByRole('link', { name: recipe }).click();
            await expect(page.getByRole('heading', { name: recipe })).toBeVisible();
            await expect(page.getByText(ingredient)).toBeVisible();
        });

        await test.step('add it to the list', async () => {
            await page.request.post(`/api/households/shopping/lists/${list.id}/recipe`, {
                data: [{ recipeId: (await (await page.request.get(`/api/recipes/${slug}`)).json()).id, recipeIncrementQuantity: 1 }],
            });
            await page.goto(`/shopping-lists/${list.id}`);
            await expect(page.getByRole('checkbox', { name: ingredient })).toBeVisible();
        });

        // Only Chromium lets a test cut off the connection of a service worker
        if (browserName === 'chromium') {
            await test.step('open the app and tick the item offline', async () => {
                await page.evaluate(() => navigator.serviceWorker.ready);
                // The copy of the list is saved a moment after the list loads
                await expect.poll(() => page.evaluate(() => localStorage.getItem('mealie.offline') ?? '')).toContain(list.id);
                await context.setOffline(true);
                await page.reload();
                await page.getByRole('checkbox', { name: ingredient }).check();
                await expect(page.getByText('No connection to the server.')).toBeVisible();
                await context.setOffline(false);
            });
        }
        else {
            await page.getByRole('checkbox', { name: ingredient }).check();
        }

        await test.step('the server gets the change', async () => {
            await expect.poll(async () => {
                const saved = await (await page.request.get(`/api/households/shopping/lists/${list.id}`)).json();
                return saved.listItems.map((item: { checked: boolean }) => item.checked);
            }, { timeout: 30000 }).toEqual([true]);
        });
    }
    finally {
        await context.setOffline(false);
        await page.request.delete(`/api/households/shopping/lists/${list.id}`);
        await page.request.delete(`/api/recipes/${slug}`);
    }
});

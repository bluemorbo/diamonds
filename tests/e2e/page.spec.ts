import { expect, test } from '@playwright/test';

test('the browser tab icons and the picture for shared links all exist', async ({ page, request }) => {
  await page.goto('/');

  const addresses = await page
    .locator('link[rel*="icon"], meta[property="og:image"]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('href') ?? element.getAttribute('content')));

  expect(addresses).toHaveLength(4);

  const types = await Promise.all(
    addresses.map(async (address) => {
      const response = await request.get(address ?? 'missing');

      return response.headers()['content-type'];
    }),
  );

  // A missing file would come back as a web page.
  types.forEach((type) => {
    expect(type).toMatch(/^image\//);
  });
});

test('search engines are told that they can visit every page', async ({ request }) => {
  const response = await request.get('/robots.txt');

  expect(response.headers()['content-type']).toMatch(/^text\/plain/);
  expect(await response.text()).toBe('User-agent: *\nAllow: /\n');
});

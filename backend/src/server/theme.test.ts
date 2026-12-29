import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

const colors = Object.fromEntries(['background', 'text', 'mutedText', 'primary', 'onPrimary', 'border', 'navbarBg',
  'navbarText', 'buttonBg', 'buttonText', 'cartBg', 'cartText', 'cardBg', 'productCardBg', 'tabsBg', 'footerBg',
  'footerText'].map((key) => [key, '#AABBCC']));
const words = { ar: '', en: '' };
const cards = { style: 'minimal', ratio: 'square', columns: 3, count: 8 };
const config = {
  version: 2, themeId: 'volt', colors: { light: colors, dark: colors },
  fonts: { ar: 'Cairo', en: 'Inter' }, sizes: { heading: 'lg', description: 'md', button: 'md', productText: 'sm' }, corners: 'soft',
  sections: ['hero', 'banner', 'topProducts', 'latestProducts'].map((type) => ({ type, enabled: true })),
  navbar: { style: 'pill', sticky: true }, hero: { style: 'split', title: words, text: words },
  topProducts: cards, latestProducts: cards, banner: { title: words, text: words, image: '' },
  logo: 'https://c.test/logo.png',
  footer: { about: words, address: words, phone: '', whatsapp: '', email: '', facebook: '', instagram: '', tiktok: '' },
};

test('theme draft, publish and storefront', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  try {
    let token = '';
    const call = async (method: string, path: string, body?: object) => {
      const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
      return { status: response.status, body: await response.json() };
    };
    token = (await call('POST', '/auth/login', demo)).body.data.accessToken;
    const root = `/stores/${(await call('GET', '/auth/me')).body.data.stores[0].id}/theme`;
    assert.equal((await call('POST', `${root}/publish`)).body.error.code, 'NO_DRAFT');
    for (const bad of [{ logo: 'javascript:alert(1)' }, { themeId: 'x' }, { fonts: { ar: 'Comic Sans', en: 'Inter' } }, { hero: { ...config.hero, title: { ar: '<b>', en: '' } } }]) {
      assert.equal((await call('PATCH', root, { ...config, ...bad })).status, 400);
    }
    const saved = await call('PATCH', root, config);
    assert.equal(saved.body.data.draft.colors.light.text, '#aabbcc');
    assert.equal((await call('GET', '/storefront/demo')).body.data.theme, null);
    assert.equal((await call('POST', `${root}/publish`)).status, 200);
    assert.equal((await call('GET', '/storefront/demo')).body.data.logoUrl, config.logo);
    assert.equal((await call('GET', '/storefront/demo/products?sort=latest')).body.data.length, 2);
    assert.equal((await call('GET', '/storefront/demo/products?sort=x')).status, 400);
  } finally {
    server.close();
  }
});

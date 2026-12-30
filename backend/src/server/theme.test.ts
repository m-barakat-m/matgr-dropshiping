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

    // التخصيصات المتقدمة: youtube + socials + عناصر بطاقة المنتج + slider + drop + banners + ticker
    const extended = {
      ...config,
      sections: ['hero', 'banner', 'topProducts', 'latestProducts', 'slider', 'drop', 'banners']
        .map((type) => ({ type, enabled: true })),
      topProducts: {
        ...cards, columns: 4,
        elements: { showPrice: true, showBadge: true, showAddToCart: true, showDescription: false, showRating: true },
      },
      latestProducts: {
        ...cards, columns: 3,
        elements: { showPrice: true, showBadge: false, showAddToCart: true, showDescription: true, showRating: false },
      },
      banners: [
        { id: 'b1', size: 'sm', title: words, text: words, image: 'https://c.test/b1.webp', link: 'https://c.test/offer', enabled: true },
        { id: 'b2', size: 'full', title: words, text: words, image: '', link: '', enabled: false },
      ],
      slider: {
        enabled: true, autoplay: true, intervalMs: 4000, productId: 'prod-1',
        slides: [{ image: 'https://c.test/s1.webp', title: { ar: 'عرض', en: 'Sale' }, link: 'https://c.test/s1' }],
      },
      drop: {
        enabled: true, title: { ar: 'إطلاق محدود', en: 'Limited Drop' }, text: words,
        campaignKey: 'winter-2026', ctaLabel: { ar: 'تسوق الآن', en: 'Shop Now' },
        ctaUrl: 'https://c.test/drop', endsAt: '2026-12-31T23:59:59Z', productIds: ['prod-1', 'prod-2'],
      },
      ticker: {
        enabled: true, position: 'belowNavbar', speed: 'normal',
        items: [{ ar: 'شحن مجاني للطلبات فوق 500 جنيه', en: 'Free shipping over 500 EGP' }],
      },
      footer: {
        ...config.footer,
        youtube: 'https://youtube.com/@demo',
        socials: [
          { id: 'fb', label: 'Facebook', url: 'https://facebook.com/demo', icon: 'https://c.test/facebook.webp', enabled: true },
          { id: 'yt', label: 'YouTube', url: 'https://youtube.com/@demo', icon: 'https://c.test/youtube.webp', enabled: true },
        ],
      },
    };
    const savedExt = await call('PATCH', root, extended);
    assert.equal(savedExt.status, 200);
    assert.equal(savedExt.body.data.draft.footer.socials.length, 2);
    assert.equal(savedExt.body.data.draft.banners[0].size, 'sm');
    assert.equal(savedExt.body.data.draft.ticker.position, 'belowNavbar');
    assert.equal(savedExt.body.data.draft.slider.intervalMs, 4000);
    assert.equal(savedExt.body.data.draft.drop.campaignKey, 'winter-2026');

    // رفض القيم غير الصالحة في التخصيصات الجديدة
    for (const badExt of [
      { banners: [{ id: 'b1', size: 'huge', title: words, text: words, image: '', link: '', enabled: true }] },
      { slider: { ...extended.slider, intervalMs: 500 } },
      { ticker: { ...extended.ticker, position: 'floating' } },
      { ticker: { ...extended.ticker, items: [{ ar: '<script>x</script>', en: '' }] } },
      { footer: { ...extended.footer, socials: [{ id: 'x', label: 'X', url: 'javascript:alert(1)', icon: '', enabled: true }] } },
    ]) {
      assert.equal((await call('PATCH', root, { ...extended, ...badExt })).status, 400);
    }
  } finally {
    server.close();
  }
});

test('theme media upload accepts social and slider kinds', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const r2 = { accountId: 'acc', accessKeyId: 'id', secretAccessKey: 'key', bucket: 'b', publicUrl: 'https://cdn.test' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo, r2 });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  try {
    let token = '';
    const call = async (method: string, path: string, body?: object) => {
      const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
      return { status: response.status, body: await response.json() };
    };
    token = (await call('POST', '/auth/login', demo)).body.data.accessToken;
    const root = `/stores/${(await call('GET', '/auth/me')).body.data.stores[0].id}/theme/media/upload-url`;
    for (const kind of ['logo', 'banner', 'social', 'slider']) {
      const res = await call('POST', root, { kind, contentType: 'image/webp', size: 1024 });
      assert.equal(res.status, 201);
      assert.match(res.body.data.publicUrl, new RegExp(`/theme/${kind}-`));
    }
    assert.equal((await call('POST', root, { kind: 'invalid', contentType: 'image/webp', size: 1024 })).status, 400);
  } finally {
    server.close();
  }
});

test('nexus electronics theme is accepted and publishable', async () => {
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
    const nexusConfig = {
      ...config,
      themeId: 'nexus',
      fonts: { ar: 'Alexandria', en: 'Inter' },
      corners: 'soft',
      navbar: { style: 'pill', sticky: true },
      hero: { style: 'split', title: words, text: words },
      topProducts: { ...cards, style: 'bordered', ratio: 'square', columns: 4 },
      latestProducts: { ...cards, style: 'elevated', ratio: 'landscape', columns: 3 },
    };
    const saved = await call('PATCH', root, nexusConfig);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.data.draft.themeId, 'nexus');
    const published = await call('POST', `${root}/publish`);
    assert.equal(published.status, 200);
    assert.equal((await call('GET', '/storefront/demo')).body.data.theme.themeId, 'nexus');
  } finally {
    server.close();
  }
});

test('lumina home decor and lighting theme is accepted and publishable', async () => {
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
    const luminaConfig = {
      ...config,
      themeId: 'lumina',
      fonts: { ar: 'El Messiri', en: 'Playfair Display' },
      corners: 'soft',
      navbar: { style: 'centered', sticky: true },
      hero: { style: 'editorial', title: words, text: words },
      topProducts: { ...cards, style: 'minimal', ratio: 'portrait', columns: 3 },
      latestProducts: { ...cards, style: 'elevated', ratio: 'square', columns: 4 },
    };
    const saved = await call('PATCH', root, luminaConfig);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.data.draft.themeId, 'lumina');
    const published = await call('POST', `${root}/publish`);
    assert.equal(published.status, 200);
    assert.equal((await call('GET', '/storefront/demo')).body.data.theme.themeId, 'lumina');
  } finally {
    server.close();
  }
});

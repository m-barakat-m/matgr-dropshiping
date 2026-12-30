import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

test('products: create with variant pricing, update, delete', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  let token = '';
  const call = async (method: string, path: string, body?: object) => {
    const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined };
  };
  token = (await call('POST', '/auth/login', demo)).body.data.accessToken;
  const root = `/stores/${(await call('GET', '/auth/me')).body.data.stores[0].id}/products`;

  const product = {
    name: { ar: 'قميص' }, basePrice: '100',
    options: [{ name: 'size', values: [{ value: 'M' }, { value: 'XL', price: '120' }] },
      { name: 'color', values: [{ value: 'red', price: '150' }, { value: 'blue' }] }],
    variants: [{ values: ['M', 'blue'], stock: 1 }, { values: ['XL', 'red'], stock: 2 },
      { values: ['XL', 'blue'], price: '90', stock: 0 }],
  };
  const created = await call('POST', root, product);
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.data.variants.map((v: { finalPrice: string }) => v.finalPrice), ['100', '150', '90']);
  assert.equal((await call('POST', root, { name: { ar: 'x' } })).status, 400);
  assert.equal((await call('GET', root)).body.meta.total, 3);
  const path = `${root}/${created.body.data.id}`;
  const initialVariantIds = created.body.data.variants.map((v: { id: string }) => v.id);
  const patched = await call('PATCH', path, {
    basePrice: '110',
    variants: [
      { values: ['M', 'blue'], stock: 5 },
      { values: ['XL', 'red'], stock: 2 },
      { values: ['XL', 'blue'], price: '95', stock: 1 },
    ],
  });
  assert.equal(patched.body.data.variants[0].finalPrice, '110');
  assert.deepEqual(patched.body.data.variants.map((v: { id: string }) => v.id), initialVariantIds);

  // Arabic slug lookup on storefront
  const arabicSlug = 'قميص-قطن';
  assert.equal((await call('PATCH', path, { slug: arabicSlug })).status, 200);
  const storefrontProduct = await call('GET', `/storefront/demo/products/${encodeURIComponent(arabicSlug)}`);
  assert.equal(storefrontProduct.status, 200);
  assert.equal(storefrontProduct.body.data.id, created.body.data.id);

  assert.equal((await call('DELETE', path)).status, 204);
  assert.equal((await call('GET', path)).status, 404);
  server.close();
});

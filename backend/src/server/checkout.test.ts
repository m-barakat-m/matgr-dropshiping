import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

test('storefront: products, coupon, checkout, stock and idempotency', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  const call = async (method: string, path: string, body?: object, token = '') => {
    const headers: Record<string, string> = token ? { authorization: `Bearer ${token}` } : {};
    const response = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined };
  };
  const shop = '/storefront/demo';
  const owner = (await call('POST', '/auth/login', demo)).body.data.accessToken;
  const root = `/stores/${(await call('GET', '/auth/me', undefined, owner)).body.data.stores[0].id}`;
  const coupon = { code: 'ten', type: 'percent', value: 10, maxUses: 1 };
  assert.equal((await call('POST', `${root}/coupons`, coupon, owner)).status, 201);

  const [shirt, wallet] = (await call('GET', `${shop}/products`)).body.data;
  assert.equal((await call('GET', `${shop}/products/${shirt.slug}`)).body.data.currency, 'EGP');
  const egypt = (await call('GET', '/geo/countries')).body.data.find((c: { name: { en: string } }) => c.name.en === 'Egypt');
  const governorate = (await call('GET', `/geo/countries/${egypt.id}/governorates`)).body.data[0];
  const city = (await call('GET', `/geo/governorates/${governorate.id}/cities`)).body.data[0];
  assert.equal((await call('GET', `${shop}/shipping?governorateId=${governorate.id}`)).body.data.price, '60');

  const order = (key: string, productId: string, quantity: number, couponCode?: string) => ({
    idempotencyKey: key, customer: { name: 'Ali', phone: '01000000009' },
    shippingAddress: { governorateId: governorate.id, cityId: city.id, street: '1 Nile St' },
    items: [{ productId, quantity }], couponCode,
  });
  const body = order('key-00000001', shirt.id, 2, 'TEN');
  const first = await call('POST', `${shop}/orders`, body);
  assert.equal(first.status, 201);
  assert.equal(first.body.data.total, '510.00');
  assert.deepEqual((await call('POST', `${shop}/orders`, body)).body.data, first.body.data);
  assert.equal((await call('POST', `${shop}/orders`, order('key-00000001', shirt.id, 1))).body.error.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal((await call('POST', `${shop}/orders`, order('key-00000002', shirt.id, 1, 'TEN'))).body.error.code, 'COUPON_INVALID');
  assert.equal((await call('POST', `${shop}/orders`, order('key-00000003', wallet.id, 4))).body.error.code, 'OUT_OF_STOCK');

  const [created] = (await call('GET', `${root}/orders`, undefined, owner)).body.data;
  const cancel = { status: 'cancelled', cancelledBy: 'merchant', cancelReason: 'other' };
  assert.equal((await call('PATCH', `${root}/orders/${created.id}/status`, cancel, owner)).status, 200);
  assert.equal((await call('GET', `${shop}/products/${shirt.slug}`)).body.data.stock, 42);
  assert.equal((await call('GET', `${root}/coupons`, undefined, owner)).body.data[0].usedCount, 0);
  server.close();
});

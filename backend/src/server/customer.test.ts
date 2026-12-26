import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

test('customer session lists only own orders', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  const call = async (method: string, path: string, body?: object, token = '') => {
    const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined };
  };
  const shop = '/storefront/demo';
  const login = (email: string) => call('POST', `${shop}/auth/login`, { email, password: 'password1' });

  const token = (await login('customer@matgr.test')).body.data.accessToken;
  const orders = (await call('GET', `${shop}/orders`, undefined, token)).body.data;
  assert.equal(orders.length, 4);
  assert.equal((await call('GET', `${shop}/orders/${orders[0].id}`, undefined, token)).status, 200);

  // رمز العميل لا يدخل مسارات التاجر
  assert.equal((await call('GET', '/auth/me', undefined, token)).status, 401);

  await call('POST', `${shop}/auth/register`, { name: 'N', email: 'n@x.co', password: 'password1' });
  const other = (await login('n@x.co')).body.data.accessToken;
  assert.deepEqual((await call('GET', `${shop}/orders`, undefined, other)).body.data, []);
  assert.equal((await call('GET', `${shop}/orders/${orders[0].id}`, undefined, other)).status, 404);
  server.close();
});

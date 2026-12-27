import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

async function start() {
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
  const storeId = (await call('GET', '/auth/me')).body.data.stores[0].id as string;
  return { call, root: `/stores/${storeId}`, close: () => server.close() };
}

test('orders: history, locking and transitions', async () => {
  const { call, root, close } = await start();
  const list = (await call('GET', `${root}/orders`)).body;
  assert.equal(list.meta.total, 5);
  const [locked, pending] = list.data;
  assert.equal(locked.customer, null);
  assert.deepEqual(pending.customer.history, { confirmed: 2, unconfirmed: 1, received: 1, refused: 1 });
  assert.equal((await call('PATCH', `${root}/orders/${locked.id}/status`, { status: 'confirmed' })).status, 409);
  assert.equal((await call('PATCH', `${root}/orders/${pending.id}/status`, { status: 'delivered' })).status, 409);
  assert.equal((await call('PATCH', `${root}/orders/${pending.id}/status`, { status: 'cancelled' })).status, 400);
  assert.equal((await call('PATCH', `${root}/orders/${pending.id}/status`, { status: 'confirmed' })).status, 200);
  assert.equal((await call('GET', '/stores/other/orders')).status, 404);
  const details = (await call('GET', `${root}/orders/${pending.id}`)).body.data;
  assert.equal(details.items.length, 1);
  assert.ok(details.shippingAddress.city);
  assert.equal((await call('GET', `${root}/orders/${locked.id}`)).body.data.shippingAddress, null);
  close();
});

test('roles: custom role lifecycle', async () => {
  const { call, root, close } = await start();
  const created = await call('POST', `${root}/roles`, { name: 'Care', permissions: ['orders:read'] });
  assert.equal(created.status, 201);
  assert.equal((await call('POST', `${root}/roles`, { name: 'X', permissions: ['store:delete'] })).status, 400);
  assert.equal((await call('PATCH', `${root}/roles/owner`, { name: 'X' })).status, 403);
  assert.equal((await call('DELETE', `${root}/roles/${created.body.data.id}`)).status, 204);
  close();
});

test('guest tracking needs number and phone together', async () => {
  const { call, close } = await start();
  const path = '/storefront/demo/orders/track';
  const found = await call('POST', path, { number: 4, phone: '01000000001' });
  assert.equal(found.status, 200);
  assert.equal(found.body.data.steps[0].state, 'current');
  assert.equal(found.body.data.customer, undefined);
  assert.equal((await call('POST', path, { number: 4, phone: '01000000002' })).body.error.code, 'ORDER_NOT_FOUND');
  close();
});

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

test('geo and shipping zones', async () => {
  const { call, root, close } = await start();
  const countries = (await call('GET', '/geo/countries')).body.data;
  assert.equal(countries.length, 8);
  const egypt = countries.find((c: { name: { en: string } }) => c.name.en === 'Egypt');
  const governorates = (await call('GET', `/geo/countries/${egypt.id}/governorates`)).body.data;
  const zone = { countryId: egypt.id, name: 'Delta', price: '50', isActive: true, governorateIds: [governorates[0].id] };
  assert.equal((await call('PUT', `${root}/shipping/countries/${egypt.id}`, { price: '70' })).status, 204);
  assert.equal((await call('POST', `${root}/shipping/zones`, zone)).status, 201);
  assert.equal((await call('POST', `${root}/shipping/zones`, zone)).body.error.code, 'GOVERNORATE_ALREADY_ZONED');
  const saved = (await call('GET', `${root}/shipping`)).body.data;
  assert.equal(saved.countries[0].price, '70');
  assert.equal(saved.zones.length, 1);
  close();
});

test('plans, subscription and referral', async () => {
  const { call, close } = await start();
  assert.equal((await call('GET', '/subscription')).body.data, null);
  assert.equal((await call('POST', '/subscription', { planKey: 'unlimited' })).status, 204);
  assert.equal((await call('GET', '/subscription')).body.data.planKey, 'unlimited');
  assert.match((await call('GET', '/referral')).body.data.url, /\/signup\?ref=/);
  close();
});

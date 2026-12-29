import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

test('wallet top-up and analytics', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const r2 = { accountId: 'a', accessKeyId: 'i', secretAccessKey: 'k', bucket: 'b', publicUrl: 'https://c.test', privateBucket: 'p' };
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
    assert.equal((await call('GET', '/wallet')).body.data.availableCredit, '300.00');
    const signed = (await call('POST', '/wallet/receipts/upload-url', { contentType: 'image/png', size: 10 })).body.data;
    assert.match(signed.uploadUrl, /\/p\/receipts\//);
    const topup = { method: 'instapay', amount: '50', senderName: 'Ali', senderPhone: '01000000001', receiptKey: signed.key };
    assert.equal((await call('POST', '/wallet/topup-requests', topup)).status, 201);
    assert.equal((await call('POST', '/wallet/topup-requests', topup)).status, 400);

    const storeId = (await call('GET', '/auth/me')).body.data.stores[0].id;
    const data = (await call('GET', `/stores/${storeId}/analytics?period=month`)).body.data;
    assert.equal(data.current.length, 30);
    assert.equal(data.current.reduce((sum: number, d: { orders: number }) => sum + d.orders, 0), 5);
    assert.equal(data.customers.new, 2);
    assert.equal((await call('GET', `/stores/${storeId}/analytics?period=x`)).status, 400);
  } finally {
    server.close();
  }
});

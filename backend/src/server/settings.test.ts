import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

test('payment gateways and stats', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  let token = '';
  const call = async (method: string, path: string, body?: object) => {
    const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    const json = response.headers.get('content-type')?.includes('json');
    return { status: response.status, raw, body: json ? JSON.parse(raw) : undefined };
  };
  token = (await call('POST', '/auth/login', demo)).body.data.accessToken;
  const root = `/stores/${(await call('GET', '/auth/me')).body.data.stores[0].id}`;

  const gateway = { provider: 'kashier', credentials: { merchantId: 'MID-1', paymentApiKey: 'key-12345678', secretKey: 'secret-12345678' } };
  const created = await call('POST', `${root}/payment-gateways`, gateway);
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.data.configured, { merchantId: 'MID-1' });
  assert.match(created.body.data.webhookUrl, /\/webhooks\/payment\/[^/]+\/kashier$/);
  assert.equal((await call('POST', `${root}/payment-gateways`, gateway)).body.error.code, 'GATEWAY_EXISTS');
  assert.equal((await call('POST', `${root}/payment-gateways`, { provider: 'fawry', credentials: {} })).status, 400);
  assert.ok(!(await call('GET', `${root}/payment-gateways`)).raw.includes('12345678'));
  const path = `${root}/payment-gateways/${created.body.data.id}`;
  assert.equal((await call('PATCH', path, { isActive: true })).body.error.code, 'NOT_VERIFIED');
  assert.equal((await call('POST', `${path}/verify`)).status, 501);
  assert.equal((await call('GET', `${root}/audit-logs`)).body.data.length, 1);

  // Webhooks: تحقق التوقيع ومنع التكرار لبوابة Kashier
  const { createHmac } = await import('node:crypto');
  const webhookPath = new URL(created.body.data.webhookUrl).pathname.replace(/^\/v1/, '');
  const payload = JSON.stringify({ eventId: 'evt-1', status: 'paid' });
  const badSig = await fetch(base + webhookPath, { method: 'POST', headers: { 'x-kashier-signature': 'bad' }, body: payload });
  assert.equal(badSig.status, 401);
  assert.equal((await badSig.json()).error.code, 'INVALID_SIGNATURE');
  const validSig = createHmac('sha256', 'secret-12345678').update(payload).digest('hex');
  const first = await fetch(base + webhookPath, { method: 'POST', headers: { 'x-kashier-signature': validSig }, body: payload });
  assert.equal(first.status, 200);
  assert.deepEqual((await first.json()).data, { received: true, duplicate: false });
  const dup = await fetch(base + webhookPath, { method: 'POST', headers: { 'x-kashier-signature': validSig }, body: payload });
  assert.equal(dup.status, 200);
  assert.deepEqual((await dup.json()).data, { received: true, duplicate: true });
  const missingGateway = await fetch(`${base}/webhooks/payment/unknown-store/kashier`, { method: 'POST', body: payload });
  assert.equal(missingGateway.status, 404);
  assert.equal((await call('GET', `${root}/audit-logs`)).body.data.length, 2);

  const stats = (await call('GET', `${root}/stats`)).body.data;
  assert.equal(stats.orders, 5);
  assert.equal(stats.sales, 625);
  assert.equal(stats.deliveryRate, 0.5);
  assert.match((await call('GET', `${root}/stats/export`)).raw, /^number,date,status,total,currency/);
  server.close();
});

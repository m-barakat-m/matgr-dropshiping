import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp, type AppOptions } from './app.ts';

async function start(r2?: AppOptions['r2']) {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo, r2 });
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
  const [product] = (await call('GET', root)).body.data;
  return { call, images: `${root}/${product.id}/images`, close: () => server.close() };
}

test('images: signed upload into store and product folders', async () => {
  const { call, images, close } = await start(
    { accountId: 'acc', accessKeyId: 'id', secretAccessKey: 'key', bucket: 'b', publicUrl: 'https://cdn.test' });
  const file = { contentType: 'image/png', size: 1000 };
  const signed = (await call('POST', `${images}/upload-url`, file)).body.data;
  assert.match(signed.key, /^demo\/cotton-t-shirt-[0-9a-f]{8}\/.+\.png$/);
  assert.match(signed.uploadUrl, /content-length%3Bcontent-type%3Bhost/);
  assert.equal((await call('POST', `${images}/upload-url`, { ...file, contentType: 'image/svg+xml' })).status, 400);
  assert.equal((await call('POST', `${images}/upload-url`, { ...file, size: 6_000_000 })).status, 400);
  assert.equal((await call('POST', images, { key: 'other/x.png' })).status, 400);
  assert.equal((await call('POST', images, { key: signed.key })).body.data.images.length, 1);
  close();
});

test('images: unavailable without R2 settings', async () => {
  const { call, images, close } = await start();
  assert.equal((await call('POST', `${images}/upload-url`, {})).body.error.code, 'UPLOADS_UNAVAILABLE');
  close();
});

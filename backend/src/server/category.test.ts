import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

test('categories: tree, cycles and delete', async () => {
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
  const root = `/stores/${(await call('GET', '/auth/me')).body.data.stores[0].id}/categories`;
  const parent = (await call('POST', root, { name: { ar: 'ملابس' } })).body.data;
  const child = (await call('POST', root, { name: { ar: 'قمصان' }, parentId: parent.id, sortOrder: 1 })).body.data;
  assert.equal(child.parentId, parent.id);
  assert.equal((await call('POST', root, { name: { en: 'x' } })).status, 400);
  assert.equal((await call('PATCH', `${root}/${parent.id}`, { parentId: child.id })).status, 400);
  assert.equal((await call('PATCH', `${root}/${child.id}`, { slug: parent.slug })).body.error.code, 'SLUG_TAKEN');
  assert.equal((await call('DELETE', `${root}/${parent.id}`)).status, 204);
  const left = (await call('GET', root)).body.data;
  assert.deepEqual(left.map((c: { parentId: string | null }) => c.parentId), [null]);
  server.close();
});

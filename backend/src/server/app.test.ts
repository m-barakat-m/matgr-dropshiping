import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

const origin = 'http://localhost:3000';

async function start() {
  const links: string[] = [];
  const server = await createApp({ webOrigin: origin, secret: 's', sendLink: (_, url) => links.push(url) });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/auth`;
  const call = async (method: string, path: string, body?: object, headers: Record<string, string> = {}) => {
    const response = await fetch(base + path, { method, headers: { origin, ...headers }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined, cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '' };
  };
  return { call, links, close: () => server.close() };
}

test('register, verify, login, me, refresh, logout', async () => {
  const { call, links, close } = await start();
  const account = { name: 'A', email: 'a@b.co', password: 'password1' };
  assert.equal((await call('POST', '/register', account)).status, 201);
  assert.equal((await call('POST', '/login', account)).body.error.code, 'EMAIL_NOT_VERIFIED');
  const token = new URL(links[0]!).searchParams.get('token');
  assert.equal((await call('POST', '/verify-email', { token })).status, 204);
  const login = await call('POST', '/login', account);
  assert.equal(login.status, 200);
  const me = await call('GET', '/me', undefined, { authorization: `Bearer ${login.body.data.accessToken}` });
  assert.equal(me.body.data.user.email, 'a@b.co');
  assert.equal((await call('POST', '/refresh', undefined, { cookie: login.cookie })).body.error.code, 'CSRF_INVALID');
  const next = await call('POST', '/refresh', undefined, { cookie: login.cookie, 'x-csrf': '1' });
  assert.equal(next.status, 200);
  assert.equal((await call('POST', '/logout', undefined, { cookie: next.cookie, 'x-csrf': '1' })).status, 204);
  assert.equal((await call('POST', '/refresh', undefined, { cookie: next.cookie, 'x-csrf': '1' })).status, 401);
  close();
});

test('password reset revokes the old password', async () => {
  const { call, links, close } = await start();
  await call('POST', '/register', { name: 'A', email: 'a@b.co', password: 'password1' });
  assert.equal((await call('POST', '/forgot-password', { email: 'a@b.co' })).status, 202);
  const token = new URL(links[1]!).searchParams.get('token');
  assert.equal((await call('POST', '/reset-password', { token, password: 'password2' })).status, 204);
  assert.equal((await call('POST', '/login', { email: 'a@b.co', password: 'password1' })).status, 401);
  close();
});

test('X-Store-Subdomain mismatch returns 400 TENANT_MISMATCH', async () => {
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: origin, secret: 's', sendLink: () => {}, demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  const call = async (method: string, path: string, body?: object, headers: Record<string, string> = {}) => {
    const response = await fetch(base + path, { method, headers: { origin, ...headers }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined };
  };
  const token = (await call('POST', '/auth/login', demo)).body.data.accessToken;
  const storeId = (await call('GET', '/auth/me', undefined, { authorization: `Bearer ${token}` })).body.data.stores[0].id;
  const mismatch = await call('GET', `/stores/${storeId}/products`, undefined, {
    authorization: `Bearer ${token}`, 'x-store-subdomain': 'other-store',
  });
  assert.equal(mismatch.status, 400);
  assert.equal(mismatch.body.error.code, 'TENANT_MISMATCH');
  const match = await call('GET', `/stores/${storeId}/products`, undefined, {
    authorization: `Bearer ${token}`, 'x-store-subdomain': 'demo',
  });
  assert.equal(match.status, 200);
  server.close();
});

test('register links valid referralCode and ignores unknown code', async () => {
  const links: string[] = [];
  const demo = { email: 'd@x.co', password: 'password1' };
  const server = await createApp({ webOrigin: origin, secret: 's', sendLink: (_, url) => links.push(url), demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  const call = async (method: string, path: string, body?: object, headers: Record<string, string> = {}) => {
    const response = await fetch(base + path, { method, headers: { origin, ...headers }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined };
  };
  const demoToken = (await call('POST', '/auth/login', demo)).body.data.accessToken;
  const referralCode = (await call('GET', '/referral', undefined, { authorization: `Bearer ${demoToken}` })).body.data.code;
  const unknown = await call('POST', '/auth/register', { name: 'U', email: 'u@b.co', password: 'password1', referralCode: 'NOPE999' });
  assert.equal(unknown.status, 201);
  const valid = await call('POST', '/auth/register', { name: 'R', email: 'r@b.co', password: 'password1', referralCode });
  assert.equal(valid.status, 201);
  server.close();
});

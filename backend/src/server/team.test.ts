import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

async function start() {
  const demo = { email: 'd@x.co', password: 'password1' };
  const links: string[] = [];
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: (_, url) => links.push(url), demo });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  const call = async (method: string, path: string, token = '', body?: object) => {
    const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined };
  };
  const login = async (email: string, password = 'password1') =>
    (await call('POST', '/auth/login', '', { email, password })).body.data?.accessToken as string;
  const signup = async (email: string) => {
    await call('POST', '/auth/register', '', { name: 'N', email, password: 'password1' });
    await call('POST', '/auth/verify-email', '', { token: new URL(links.at(-1)!).searchParams.get('token') });
    return login(email);
  };
  return { call, login, signup, close: () => server.close() };
}

test('store, profile and password', async () => {
  const { call, login, signup, close } = await start();
  const token = await signup('a@x.co');
  assert.equal((await call('GET', '/stores/check-subdomain?subdomain=demo', token)).body.data.available, false);
  const store = { name: 'S', subdomain: 'shop-a', defaultLocale: 'ar', currency: 'EGP' };
  const created = await call('POST', '/stores', token, store);
  assert.equal(created.status, 201);
  assert.equal((await call('POST', '/stores', token, store)).body.error.code, 'SUBDOMAIN_TAKEN');
  const path = `/stores/${created.body.data.store.id}`;
  assert.equal((await call('PATCH', path, token, { name: 'New' })).body.data.store.name, 'New');
  assert.equal((await call('GET', `${path}/orders`, token)).body.data.length, 0);
  assert.equal((await call('PATCH', '/auth/me', token, { name: 'Ali' })).body.data.user.name, 'Ali');
  const change = { currentPassword: 'password1', newPassword: 'password2' };
  assert.equal((await call('POST', '/auth/change-password', token, change)).status, 204);
  assert.ok(await login('a@x.co', 'password2'));
  close();
});

test('invitation gives limited access', async () => {
  const { call, login, signup, close } = await start();
  const owner = await login('d@x.co');
  const storeId = (await call('GET', '/auth/me', owner)).body.data.stores[0].id;
  const root = `/stores/${storeId}`;
  const invite = await call('POST', `${root}/staff/invite`, owner, { roleIds: ['supervision_manager'] });
  assert.match(invite.body.data.inviteUrl, /\/invitations\/accept\?token=/);
  const member = await signup('m@x.co');
  assert.equal((await call('GET', `${root}/staff`, member)).status, 404);
  const token = new URL(invite.body.data.inviteUrl).searchParams.get('token');
  assert.equal((await call('POST', '/invitations/accept', member, { token })).status, 200);
  const team = (await call('GET', `${root}/staff`, member)).body.data;
  assert.equal(team.length, 2);
  assert.equal((await call('PATCH', root, member, { name: 'x' })).status, 403);
  assert.equal((await call('GET', `${root}/shipping`, member)).status, 403);
  assert.equal((await call('POST', `${root}/staff/invite`, member, { roleIds: ['owner'] })).status, 403);
  const ownerId = team.find((m: { roles: string[] }) => m.roles.includes('owner')).userId;
  assert.equal((await call('DELETE', `${root}/staff/${ownerId}`, member)).status, 403);
  assert.equal((await call('DELETE', `${root}/staff/${ownerId}`, owner)).body.error.code, 'LAST_OWNER');
  close();
});

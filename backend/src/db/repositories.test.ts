import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { postgresStoreRepository } from './store-repository.ts';
import { postgresUserRepository } from './user-repository.ts';

const url = process.env.DATABASE_URL;

test('users and stores in PostgreSQL with RLS', { skip: !url && 'DATABASE_URL غير مضبوط' }, async () => {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, options: '-c role=app_user' });
  try {
    const users = postgresUserRepository(pool);
    const stores = postgresStoreRepository(pool);
    const account = () => ({ name: 'T', email: `${randomUUID()}@t.co`, locale: 'ar', passwordHash: 'h' });

    const input = account();
    const ownerId = await users.create(input);
    await assert.rejects(users.create(input), { code: 'EMAIL_TAKEN' });
    assert.equal((await users.findByEmail(input.email.toUpperCase()))?.id, ownerId);
    assert.equal(await users.markVerified(ownerId), true);
    assert.equal((await users.findById(ownerId))?.verified, true);

    const owner = (await users.findById(ownerId))!;
    const stranger = (await users.findById(await users.create(account())))!;
    const data = { name: 'S', subdomain: `s-${randomUUID().slice(0, 8)}`, defaultLocale: 'ar', currency: 'EGP' };
    const store = await stores.create(owner, data);
    await assert.rejects(stores.create(stranger, data), { code: 'SUBDOMAIN_TAKEN' });
    assert.equal(await stores.isSubdomainTaken(data.subdomain), true);

    const [listed] = await stores.listFor(owner);
    assert.deepEqual(listed?.roles, ['owner']);
    assert.ok(listed?.permissions.includes('store:delete'));
    assert.deepEqual(await stores.listFor(stranger), []);
    assert.equal(await stores.find(stranger, store.id), null);
    assert.equal(await stores.update(stranger, store.id, { ...data, name: 'X' }), null);
    assert.equal((await stores.update(owner, store.id, { ...data, name: 'New' }))?.name, 'New');
  } finally {
    await pool.end();
  }
});

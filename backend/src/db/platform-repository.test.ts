import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { postgresUserRepository } from './user-repository.ts';
import { postgresStoreRepository } from './store-repository.ts';
import { postgresPlatformRepository } from './platform-repository.ts';

const url = process.env.DATABASE_URL;

test('wallet, theme and gateways in PostgreSQL with RLS', { skip: !url && 'DATABASE_URL غير مضبوط' }, async () => {
  const pool = new pg.Pool({ connectionString: url });
  try {
    const users = postgresUserRepository(pool);
    const stores = postgresStoreRepository(pool);
    const platform = postgresPlatformRepository(pool);

    const tag = randomUUID().slice(0, 8);
    const userAId = await users.create({
      name: 'Platform A', email: `plat-a-${tag}@matgr.test`, locale: 'ar', passwordHash: 'hash-a',
    });
    const userA = (await users.findById(userAId))!;
    const storeA = await stores.create(
      { id: userA.id, merchantId: userA.merchantId },
      { name: 'Platform Store A', subdomain: `plat-a-${tag}`, defaultLocale: 'ar', currency: 'EGP' },
    );

    const userBId = await users.create({
      name: 'Platform B', email: `plat-b-${tag}@matgr.test`, locale: 'ar', passwordHash: 'hash-b',
    });
    const userB = (await users.findById(userBId))!;
    const storeB = await stores.create(
      { id: userB.id, merchantId: userB.merchantId },
      { name: 'Platform Store B', subdomain: `plat-b-${tag}`, defaultLocale: 'ar', currency: 'EGP' },
    );

    const merchantA = { userId: userA.id, merchantId: userA.merchantId };
    const merchantB = { userId: userB.id, merchantId: userB.merchantId };
    const storeActorA = { ...merchantA, storeId: storeA.id };
    const storeActorB = { ...merchantB, storeId: storeB.id };

    // Wallet summary + topup request + RLS
    const summaryA = await platform.wallet.getSummary(merchantA);
    assert.equal(summaryA.currency, 'EGP');
    const topup = await platform.wallet.createTopupRequest(merchantA, {
      method: 'vodafone_cash',
      amount: '250.000',
      senderName: 'Mohamed',
      senderPhone: '+201000000009',
      receiptImageUrl: 'https://cdn.test/receipt.png',
    });
    assert.equal(topup.status, 'pending');
    assert.equal((await platform.wallet.listTopupRequests(merchantA)).length, 1);
    assert.equal((await platform.wallet.listTopupRequests(merchantB)).length, 0);

    // Theme draft & publish + RLS
    assert.equal(await platform.theme.get(storeActorA), null);
    const draft = await platform.theme.saveDraft(storeActorA, 'theme-1', { version: 2, themeId: 'theme-1' });
    assert.equal(draft.themeSlug, 'theme-1');
    assert.equal(draft.publishedAt, null);
    const published = await platform.theme.publish(storeActorA);
    assert.ok(published?.publishedAt);
    assert.deepEqual(published?.published, { version: 2, themeId: 'theme-1' });
    assert.equal(await platform.theme.get(storeActorB), null);

    // Payment gateways upsert, list, delete + RLS
    const gw = await platform.gateways.upsert(storeActorA, {
      provider: 'kashier',
      apiKeyEncrypted: '1.enc-key',
      apiSecretEncrypted: '1.enc-sec',
      config: { merchantId: 'MID-1' },
      mode: 'test',
      keyVersion: 1,
    });
    assert.equal(gw.provider, 'kashier');
    assert.equal(gw.isActive, false);
    assert.equal(gw.verifiedAt, null);
    assert.equal((await platform.gateways.list(storeActorA)).length, 1);
    assert.equal((await platform.gateways.list(storeActorB)).length, 0);
    assert.equal(await platform.gateways.delete(storeActorB, gw.id), false);
    assert.equal(await platform.gateways.delete(storeActorA, gw.id), true);
  } finally {
    await pool.end();
  }
});

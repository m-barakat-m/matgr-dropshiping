import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { postgresUserRepository } from './user-repository.ts';
import { postgresStoreRepository } from './store-repository.ts';
import { CatalogConflictError, postgresProductRepository } from './product-repository.ts';

const url = process.env.DATABASE_URL;

test('products and categories in PostgreSQL with RLS and variant_price', { skip: !url && 'DATABASE_URL غير مضبوط' }, async () => {
  const pool = new pg.Pool({ connectionString: url });
  try {
    const users = postgresUserRepository(pool);
    const stores = postgresStoreRepository(pool);
    const catalog = postgresProductRepository(pool);

    const tag = randomUUID().slice(0, 8);
    const userAId = await users.create({
      name: 'Merchant A', email: `a-${tag}@matgr.test`, locale: 'ar', passwordHash: 'hash-a',
    });
    const userA = (await users.findById(userAId))!;
    const storeA = await stores.create(
      { id: userA.id, merchantId: userA.merchantId },
      { name: 'Store A', subdomain: `store-a-${tag}`, defaultLocale: 'ar', currency: 'EGP' },
    );

    const userBId = await users.create({
      name: 'Merchant B', email: `b-${tag}@matgr.test`, locale: 'ar', passwordHash: 'hash-b',
    });
    const userB = (await users.findById(userBId))!;
    const storeB = await stores.create(
      { id: userB.id, merchantId: userB.merchantId },
      { name: 'Store B', subdomain: `store-b-${tag}`, defaultLocale: 'ar', currency: 'EGP' },
    );

    const actorA = { userId: userA.id, merchantId: userA.merchantId, storeId: storeA.id };
    const actorB = { userId: userB.id, merchantId: userB.merchantId, storeId: storeB.id };

    const cat = await catalog.createCategory(actorA, { slug: 'shirts', name: { ar: 'قمصان', en: 'Shirts' } });
    assert.equal(cat.slug, 'shirts');

    const product = await catalog.createProduct(actorA, {
      slug: `shirt-${tag}`,
      name: { ar: 'قميص قطن', en: 'Cotton Shirt' },
      basePrice: '100.000',
      categoryIds: [cat.id],
      options: [
        { name: { ar: 'المقاس' }, values: [{ value: { ar: 'M' } }, { value: { ar: 'XL' }, priceOverride: '120.000' }] },
        { name: { ar: 'اللون' }, values: [{ value: { ar: 'أحمر' }, priceOverride: '150.000' }, { value: { ar: 'أزرق' } }] },
      ],
      variants: [
        { sku: `M-BLUE-${tag}`, stock: 5, valueIndexes: [0, 1] },
        { sku: `XL-RED-${tag}`, stock: 2, valueIndexes: [1, 0] },
        { sku: `XL-BLUE-${tag}`, price: '90.000', stock: 1, valueIndexes: [1, 1] },
      ],
    });

    assert.deepEqual(
      product.variants.map((v) => v.finalPrice).sort(),
      ['100.000', '150.000', '90.000'].sort(),
    );

    // Duplicate slug inside same store must fail
    await assert.rejects(
      () => catalog.createProduct(actorA, { slug: `shirt-${tag}`, name: { ar: 'مكرر' }, basePrice: '50' }),
      (err: unknown) => err instanceof CatalogConflictError && err.code === 'SLUG_TAKEN',
    );

    // RLS: Store B cannot see or delete Store A's products or categories
    assert.equal((await catalog.listProducts(actorB)).length, 0);
    assert.equal((await catalog.listCategories(actorB)).length, 0);
    assert.equal(await catalog.deleteProduct(actorB, product.id), false);

    // Store A sees and deletes its own product
    assert.equal((await catalog.listProducts(actorA)).length, 1);
    assert.equal(await catalog.deleteProduct(actorA, product.id), true);
    assert.equal((await catalog.listProducts(actorA)).length, 0);
  } finally {
    await pool.end();
  }
});

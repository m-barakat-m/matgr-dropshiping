import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { postgresUserRepository } from './user-repository.ts';
import { postgresStoreRepository } from './store-repository.ts';
import { postgresProductRepository } from './product-repository.ts';
import { postgresOrderRepository } from './order-repository.ts';

const url = process.env.DATABASE_URL;

test('orders in PostgreSQL with RLS, triggers and customer_history', { skip: !url && 'DATABASE_URL غير مضبوط' }, async () => {
  const pool = new pg.Pool({ connectionString: url });
  try {
    const users = postgresUserRepository(pool);
    const stores = postgresStoreRepository(pool);
    const catalog = postgresProductRepository(pool);
    const orders = postgresOrderRepository(pool);

    const tag = randomUUID().slice(0, 8);
    const userAId = await users.create({
      name: 'Order Merchant A', email: `ord-a-${tag}@matgr.test`, locale: 'ar', passwordHash: 'hash-a',
    });
    const userA = (await users.findById(userAId))!;
    const storeA = await stores.create(
      { id: userA.id, merchantId: userA.merchantId },
      { name: 'Order Store A', subdomain: `ord-a-${tag}`, defaultLocale: 'ar', currency: 'EGP' },
    );

    const userBId = await users.create({
      name: 'Order Merchant B', email: `ord-b-${tag}@matgr.test`, locale: 'ar', passwordHash: 'hash-b',
    });
    const userB = (await users.findById(userBId))!;
    const storeB = await stores.create(
      { id: userB.id, merchantId: userB.merchantId },
      { name: 'Order Store B', subdomain: `ord-b-${tag}`, defaultLocale: 'ar', currency: 'EGP' },
    );

    const actorA = { userId: userA.id, merchantId: userA.merchantId, storeId: storeA.id };
    const actorB = { userId: userB.id, merchantId: userB.merchantId, storeId: storeB.id };

    const product = await catalog.createProduct(actorA, {
      slug: `item-${tag}`,
      name: { ar: 'منتج اختبار', en: 'Test Item' },
      basePrice: '150.000',
      stock: 10,
    });
    const variantId = product.variants[0]!.id;

    // Order 1: confirm & deliver
    const order1 = await orders.createOrder(actorA, {
      customerName: 'Ahmed',
      customerPhone: '+201000000001',
      currency: 'EGP',
      shippingAddress: { city: 'Cairo', street: 'Main St' },
      totalAmount: '150.000',
      items: [{ productId: product.id, variantId, productName: product.name, quantity: 1, unitPrice: '150.000' }],
    });
    assert.equal(order1.orderNumber, '1');
    assert.equal(order1.isLocked, false);
    assert.equal(await orders.updateStatus(actorA, order1.id, 'confirmed'), true);
    assert.equal(await orders.updateStatus(actorA, order1.id, 'delivered'), true);

    // Order 2: same customer phone, should see 1 confirmed & 1 received in history
    const order2 = await orders.createOrder(actorA, {
      customerName: 'Ahmed',
      customerPhone: '+201000000001',
      currency: 'EGP',
      shippingAddress: { city: 'Cairo', street: 'Main St' },
      totalAmount: '300.000',
      items: [{ productId: product.id, variantId, productName: product.name, quantity: 2, unitPrice: '150.000' }],
    });
    assert.equal(order2.orderNumber, '2');

    const listedA = await orders.listOrders(actorA);
    assert.equal(listedA.length, 2);
    const second = listedA.find((o) => o.id === order2.id)!;
    assert.deepEqual(second.history, { confirmed: 1, unconfirmed: 0, received: 1, refused: 0 });

    // RLS: Store B cannot see or mutate Store A orders
    assert.equal((await orders.listOrders(actorB)).length, 0);
    assert.equal(await orders.updateStatus(actorB, order2.id, 'cancelled', {
      cancelledBy: 'merchant', cancelReason: 'out_of_stock',
    }), false);
  } finally {
    await pool.end();
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

const r2 = { accountId: 'a', accessKeyId: 'i', secretAccessKey: 'k', bucket: 'b', publicUrl: 'https://c.test', privateBucket: 'p' };
const demo = { email: 'd@x.co', password: 'password1' };
const adminSeed = { email: 'a@x.co', password: 'admin-pass1', name: 'Admin One' };

async function start(role?: string) {
  const seed = role ? { ...adminSeed, role } : adminSeed;
  const server = await createApp({ webOrigin: 'http://localhost:3000', secret: 's', sendLink: () => {}, demo, adminSeed: seed, r2 });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  const login = async (account: { email: string; password: string }) => {
    const response = await fetch(`${base}/admin/auth/login`, {
      method: 'POST', headers: { origin: 'http://localhost:3000' }, body: JSON.stringify(account),
    });
    return {
      status: response.status,
      body: await response.json(),
      cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '',
    };
  };
  const adminSession = await login({ email: seed.email, password: seed.password });
  const merchantLogin = await fetch(`${base}/auth/login`, { method: 'POST', body: JSON.stringify(demo) });
  const merchant = (await merchantLogin.json()).data.accessToken;
  const makeCall = (token: string) => async (method: string, path: string, body?: object) => {
    const response = await fetch(base + path, {
      method,
      headers: { authorization: `Bearer ${token}`, origin: 'http://localhost:3000' },
      body: body && JSON.stringify(body),
    });
    const raw = await response.text();
    return { status: response.status, body: raw ? JSON.parse(raw) : undefined, raw };
  };
  return { base, login, adminSession, admin: makeCall(adminSession.body.data.accessToken), merchant: makeCall(merchant), close: () => server.close() };
}

test('admin auth, RBAC and separation from merchant tokens', async () => {
  const { base, login, adminSession, admin, merchant, close } = await start();
  try {
    const bad = await login({ email: adminSeed.email, password: 'wrong-pass1' });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.error.code, 'INVALID_CREDENTIALS');
    assert.equal(adminSession.status, 200);
    assert.equal(adminSession.body.data.role, 'super_admin');
    assert.ok(adminSession.body.data.permissions.includes('admin:wallet'));
    const me = await admin('GET', '/admin/auth/me');
    assert.equal(me.body.data.user.kind, 'admin');
    // رمز التاجر لا يفتح لوحة الأدمن
    assert.equal((await merchant('GET', '/admin/merchants')).status, 403);
    // مسار أدمن غير معروف
    assert.equal((await admin('GET', '/admin/unknown')).status, 404);
    // تجديد الجلسة بكوكي الأدمن يتطلب الترويسات
    const session = await login({ email: adminSeed.email, password: adminSeed.password });
    const noCsrf = await fetch(`${base}/admin/auth/refresh`, {
      method: 'POST', headers: { origin: 'http://localhost:3000', cookie: session.cookie }, body: '',
    });
    assert.equal(noCsrf.status, 403);
    const refreshed = await fetch(`${base}/admin/auth/refresh`, {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', cookie: session.cookie, 'x-csrf': '1' },
    });
    assert.equal(refreshed.status, 200);
  } finally {
    close();
  }
});

test('support role can read but cannot change', async () => {
  const { admin, close } = await start('support');
  try {
    assert.equal((await admin('GET', '/admin/merchants')).status, 200);
    assert.equal((await admin('GET', '/admin/stats')).status, 200);
    const merchants = (await admin('GET', '/admin/merchants')).body.data;
    assert.equal((await admin('PATCH', `/admin/merchants/${merchants[0].id}/credit-limit`, { creditLimit: '10', reason: 'x' })).status, 403);
    assert.equal((await admin('GET', '/admin/pricing')).status, 403);
    assert.equal((await admin('GET', '/admin/themes')).status, 403);
    const storeId = (await admin('GET', '/admin/stores')).body.data[0].id;
    assert.equal((await admin('PATCH', `/admin/stores/${storeId}/status`, { status: 'suspended', reason: 'x' })).status, 403);
  } finally {
    close();
  }
});

test('merchants, credit limit, topups, pricing, tiers, audit and notifications', async () => {
  const { admin, merchant, close } = await start();
  try {
    // التاجر يرفع طلب شحن
    const storeId = ((await merchant('GET', '/auth/me')).body.data.stores[0] as { id: string }).id;
    const receipt = (await merchant('POST', '/wallet/receipts/upload-url', { contentType: 'image/png', size: 10 })).body.data;
    await merchant('POST', '/wallet/topup-requests', {
      method: 'instapay', amount: '50', senderName: 'Ali', senderPhone: '01000000001', receiptKey: receipt.key,
    });
    // الأدمن يرى الطلب ويقبله فيُضاف للرصيد ويُفك حجب الطلب
    const pending = (await admin('GET', '/admin/wallet/topup-requests?status=pending')).body;
    assert.equal(pending.meta.total, 1);
    const approved = await admin('PATCH', `/admin/wallet/topup-requests/${pending.data[0].id}`, { approve: true });
    assert.equal(approved.status, 200);
    assert.equal(approved.body.data.unlockedOrders, 1);
    assert.equal((await merchant('GET', '/wallet')).body.data.balance, '249.00');
    // حد الدين اليدوي
    const merchants = (await admin('GET', '/admin/merchants')).body.data;
    assert.equal(merchants[0].stores, 1);
    const limited = await admin('PATCH', `/admin/merchants/${merchants[0].id}/credit-limit`, { creditLimit: '500', reason: 'growth' });
    assert.equal(limited.body.data.creditLimit, '500.00');
    assert.equal((await merchant('GET', '/wallet')).body.data.creditLimit, '500.00');
    // رفض طلب بلا سبب يُرفض، وسبباً يقبل
    const second = (await merchant('POST', '/wallet/receipts/upload-url', { contentType: 'image/png', size: 10 })).body.data;
    await merchant('POST', '/wallet/topup-requests', {
      method: 'vodafone_cash', amount: '30', senderName: 'Mona', senderPhone: '01100000002', receiptKey: second.key,
    });
    const pending2 = (await admin('GET', '/admin/wallet/topup-requests?status=pending')).body;
    assert.equal((await admin('PATCH', `/admin/wallet/topup-requests/${pending2.data[0].id}`, { approve: false })).status, 400);
    const rejected = await admin('PATCH', `/admin/wallet/topup-requests/${pending2.data[0].id}`, { approve: false, reason: 'receipt unclear' });
    assert.equal(rejected.body.data.status, 'rejected');
    assert.equal((await admin('PATCH', `/admin/wallet/topup-requests/${pending2.data[0].id}`, { approve: true })).status, 409);
    // التسعير وفئات الدين
    assert.equal((await admin('PATCH', '/admin/pricing', { extraOrderPrice: '2.5' })).status, 400);
    const pricing = await admin('PATCH', '/admin/pricing', { extraOrderPrice: '2.5', defaultCreditLimit: '150', reason: 'update' });
    assert.equal(pricing.body.data.extraOrderPrice, '2.50');
    assert.equal(pricing.body.data.defaultCreditLimit, '150.00');
    const tier = await admin('PUT', '/admin/credit-tiers/201', { creditLimit: '300', reason: 'tier' });
    assert.equal(tier.body.data.creditLimit, '300.00');
    const tiers = (await admin('GET', '/admin/credit-tiers')).body.data;
    assert.ok(tiers.some((t: { minTopup: string }) => t.minTopup === '201.00'));
    // السجل يجمع قرارات الأدمن وسجل المتجر (بوابة الدفع تسجل باسم صاحب المتجر)
    const gateway = await merchant('POST', '/stores/' + storeId + '/payment-gateways', {
      provider: 'kashier', credentials: { merchantId: 'MID-1', paymentApiKey: 'key-12345678', secretKey: 'secret-12345678' },
    });
    assert.equal(gateway.status, 201);
    const actions = (await admin('GET', '/admin/audit-logs')).body.data.map((e: { action: string }) => e.action);
    for (const expected of ['topup.approved', 'wallet.credit_limit', 'pricing.updated', 'wallet.credit_tier', 'gateway.created']) {
      assert.ok(actions.includes(expected), expected);
    }
    assert.ok((await merchant('GET', '/stores/' + storeId + '/audit-logs')).body.data.some((e: { action: string }) => e.action === 'gateway.created'));
    // الإشعارات وصلت للتاجر ولمتجره: طلبان للشحن وقرارا المراجعة وحد الدين
    assert.equal((await merchant('GET', '/notifications')).body.data.length, 5);
    const unread = (await merchant('GET', `/stores/${storeId}/notifications?unread=true`)).body;
    assert.equal(unread.meta.unreadCount, 5);
    const readAll = (await merchant('POST', `/stores/${storeId}/notifications/read-all`)).body.data;
    assert.equal(readAll.updated, 5);
    assert.ok((await admin('GET', '/admin/notifications')).body.data.length >= 3);
  } finally {
    close();
  }
});

test('stores status, orders, stats, plans and integrations', async () => {
  const { admin, merchant, close } = await start();
  try {
    const storeId = ((await merchant('GET', '/auth/me')).body.data.stores[0] as { id: string }).id;
    // إيقاف متجر وفتحه
    const suspended = await admin('PATCH', `/admin/stores/${storeId}/status`, { status: 'suspended', reason: 'review' });
    assert.equal(suspended.body.data.status, 'suspended');
    assert.equal((await admin('GET', '/admin/stores?status=suspended')).body.meta.total, 1);
    await admin('PATCH', `/admin/stores/${storeId}/status`, { status: 'active', reason: 'done' });
    // الطلبات والإحصائيات
    const orders = (await admin('GET', '/admin/orders')).body;
    assert.equal(orders.meta.total, 5);
    assert.equal(orders.data.find((o: { isLocked: boolean }) => o.isLocked).customer, null);
    const stats = (await admin('GET', '/admin/stats?period=month')).body.data;
    assert.equal(stats.ordersCount, 5);
    assert.equal(stats.merchantsCount, 1);
    assert.equal(stats.lockedOrdersCount, 1);
    assert.equal((await admin('GET', '/admin/stats?period=x')).status, 400);
    // الباقة: تعديل السعر يصل للتاجر، والاشتراك يظهر للأدمن
    const plan = await admin('PATCH', '/admin/plans/unlimited', { priceUsd: '45', reason: 'pricing' });
    assert.equal(plan.body.data.priceEgp, '2250.00');
    const plans = (await merchant('GET', '/plans')).body.data;
    assert.equal(plans.find((p: { key: string }) => p.key === 'unlimited').priceUsd, '45.00');
    assert.equal((await merchant('POST', '/subscription', { planKey: 'unlimited' })).status, 204);
    assert.equal((await admin('GET', '/admin/subscriptions?active=true')).body.meta.total, 1);
    // شركات الشحن والمنصات: التعطيل يخفيها عن التاجر
    assert.equal((await admin('GET', '/admin/carriers')).body.data.length, 5);
    await admin('PATCH', '/admin/carriers/jt', { isActive: false, reason: 'paused' });
    assert.equal((await merchant('GET', '/carriers')).body.data.some((c: { key: string }) => c.key === 'jt'), false);
    assert.equal((await merchant('GET', '/external-platforms')).body.data.length, 3);
    // بكسل الإعلانات: الرمز لا يعود أبداً
    const pixel = await merchant('PUT', `/stores/${storeId}/integrations/ads/meta`, { pixelId: 'P123', accessToken: 'tok123' });
    assert.equal(pixel.body.data.hasAccessToken, true);
    const ads = (await merchant('GET', `/stores/${storeId}/integrations/ads`)).body.data;
    assert.equal(ads[0].pixelId, 'P123');
    assert.ok(!(await merchant('GET', `/stores/${storeId}/integrations/ads`)).raw.includes('tok123'));
    assert.equal((await merchant('DELETE', `/stores/${storeId}/integrations/ads/meta`)).status, 204);
    // مفاتيح API: تظهر كاملة مرة واحدة
    const key = await merchant('POST', `/stores/${storeId}/api-keys`, { name: 'ERP', scopes: ['orders:read'] });
    assert.match(key.body.data.key, /^mk_/);
    assert.ok(!(await merchant('GET', `/stores/${storeId}/api-keys`)).raw.includes(key.body.data.key));
    assert.equal((await merchant('DELETE', `/stores/${storeId}/api-keys/${key.body.data.id}`)).status, 204);
  } finally {
    close();
  }
});

test('theme market: submission, review, price and ownership', async () => {
  const { admin, merchant, close } = await start();
  const palette = (prefix: string) => Object.fromEntries(
    ['bg', 'surface', 'text', 'text-muted', 'primary', 'on-primary', 'border'].map((k) => [k, `${prefix}00000`]),
  );
  const definition = {
    tokens: { light: palette('#1'), dark: palette('#2') },
    layout: { nav: 'pill', hero: 'split', card: 'dense' },
  };
  try {
    // تقديم قالب: لون خاطئ يُرفض، والصحيح يبقى بانتظار المراجعة
    const bad = { ...definition, tokens: { ...definition.tokens, light: { ...palette('#1'), bg: 'red' } } };
    assert.equal((await merchant('POST', '/themes/submissions', { slug: 'my-theme', definition: bad })).status, 400);
    const created = await merchant('POST', '/themes/submissions', { slug: 'my-theme', definition });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.status, 'pending');
    // المراجعة بصلاحية الأدمن
    const queue = (await admin('GET', '/admin/themes?status=pending')).body;
    assert.equal(queue.meta.total, 1);
    const reviewed = await admin('PATCH', `/admin/themes/${queue.data[0].id}/review`, { approve: true, priceEgp: '120' });
    assert.equal(reviewed.body.data.status, 'approved');
    assert.equal(reviewed.body.data.priceEgp, '120.00');
    // القالب يظهر في السوق ويملكه صاحبه، ولا يُشترى من نفسه
    const market = (await merchant('GET', '/themes')).body.data;
    const mine = market.find((t: { slug: string }) => t.slug === 'my-theme');
    assert.equal(mine.priceEgp, '120.00');
    assert.equal(mine.owned, true);
    assert.equal((await merchant('POST', `/themes/${mine.id}/purchase`)).body.error.code, 'THEME_NOT_FOR_SALE');
    // تعديل السعر بعد الاعتماد
    const updated = await admin('PATCH', `/admin/themes/${queue.data[0].id}`, { priceEgp: '150', reason: 'market' });
    assert.equal(updated.body.data.priceEgp, '150.00');
    // الرفض يتطلب سبباً
    await merchant('POST', '/themes/submissions', { slug: 'second-one', definition });
    const pendingAgain = (await admin('GET', '/admin/themes?status=pending')).body;
    assert.equal((await admin('PATCH', `/admin/themes/${pendingAgain.data[0].id}/review`, { approve: false, priceEgp: '0' })).status, 400);
    const rejected = await admin('PATCH', `/admin/themes/${pendingAgain.data[0].id}/review`, { approve: false, priceEgp: '0', reason: 'low contrast' });
    assert.equal(rejected.body.data.status, 'rejected');
    assert.equal(rejected.body.data.rejectionReason, 'low contrast');
  } finally {
    close();
  }
});

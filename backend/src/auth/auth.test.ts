import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RefreshTokenService } from './refresh-tokens.ts';
import { memoryRefreshRepository as memory } from './memory-refresh-repository.ts';
import { isAllowedOrigin } from '../security/origin.ts';
import { isValidSubdomain, tenantMatches } from '../tenancy/subdomain.ts';

test('rotation returns a new token', async () => {
  const service = new RefreshTokenService(memory());
  const first = await service.issue('u1');
  const next = await service.rotate(first);
  assert.equal(next.subjectId, 'u1');
  assert.notEqual(next.token, first);
});

test('reuse revokes the whole session', async () => {
  const service = new RefreshTokenService(memory());
  const first = await service.issue('u1');
  const next = await service.rotate(first);
  await assert.rejects(service.rotate(first), { code: 'REFRESH_REUSED' });
  await assert.rejects(service.rotate(next.token), { code: 'UNAUTHENTICATED' });
});

test('expired token is rejected', async () => {
  let time = new Date('2026-01-01');
  const service = new RefreshTokenService(memory(), () => time);
  const token = await service.issue('u1');
  time = new Date('2026-03-01');
  await assert.rejects(service.rotate(token), { code: 'UNAUTHENTICATED' });
});

test('origins and subdomains', () => {
  assert.ok(isAllowedOrigin('https://store1.platform.com', 'platform.com'));
  assert.equal(isAllowedOrigin('https://platform.com.evil.com', 'platform.com'), false);
  assert.equal(isAllowedOrigin('http://store1.platform.com', 'platform.com'), false);
  assert.equal(isValidSubdomain('admin'), false);
  assert.equal(tenantMatches('store1', 'store2'), false);
  assert.ok(tenantMatches('store1', undefined));
});

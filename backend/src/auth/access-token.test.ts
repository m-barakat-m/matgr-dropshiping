import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCustomerOfStore, issueAccessToken, verifyAccessToken } from './access-token.ts';

const secret = 'test-secret';
const customer = { kind: 'customer', subjectId: 'c1', storeId: 's1' } as const;

test('customer token is bound to its store', () => {
  const principal = verifyAccessToken(issueAccessToken(customer, secret), secret);
  assert.ok(principal);
  assert.equal(isCustomerOfStore(principal, 's1'), true);
  assert.equal(isCustomerOfStore(principal, 's2'), false);
});

test('tampered, foreign and expired tokens are rejected', () => {
  const token = issueAccessToken(customer, secret, 0);
  const [header, , signature] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ kind: 'admin', subjectId: 'c1', exp: 9999999999 })).toString('base64url');
  assert.equal(verifyAccessToken(`${header}.${forged}.${signature}`, secret, 0), null);
  assert.equal(verifyAccessToken(token, 'other', 0), null);
  assert.equal(verifyAccessToken(token, secret, 16 * 60 * 1000), null);
});

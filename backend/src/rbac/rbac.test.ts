import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SYSTEM_ROLES } from './permissions.ts';
import { canGrant, isValidCustomRole, resolvePermissions } from './rbac.ts';

test('multiple roles are combined', () => {
  const p = resolvePermissions([SYSTEM_ROLES.accountant, SYSTEM_ROLES.products_officer]);
  assert.ok(p.has('wallet:read') && p.has('products:create'));
});

test('nobody grants what they do not hold', () => {
  const actor = resolvePermissions([SYSTEM_ROLES.supervision_manager]);
  assert.equal(canGrant(actor, SYSTEM_ROLES.accountant), false);
  assert.equal(canGrant(resolvePermissions([SYSTEM_ROLES.owner]), SYSTEM_ROLES.accountant), true);
});

test('owner-only permissions stay with the owner', () => {
  for (const [name, perms] of Object.entries(SYSTEM_ROLES)) {
    assert.equal(isValidCustomRole(perms), name !== 'owner', name);
  }
});

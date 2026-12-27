import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { RefreshTokenService } from '../auth/refresh-tokens.ts';
import { postgresRefreshRepository } from './refresh-repository.ts';

const url = process.env.DATABASE_URL;

test('sessions in PostgreSQL', { skip: !url && 'DATABASE_URL غير مضبوط' }, async () => {
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE app_user');
    const { rows } = await client.query(
      'INSERT INTO users (email, full_name) VALUES ($1, $2) RETURNING id', [`${randomUUID()}@t.co`, 'T']);
    const userId = rows[0].id as string;
    const service = new RefreshTokenService(postgresRefreshRepository(client));

    const first = await service.issue(userId);
    const next = await service.rotate(first);
    assert.equal(next.subjectId, userId);
    await assert.rejects(service.rotate(first), { code: 'REFRESH_REUSED' });
    await assert.rejects(service.rotate(next.token), { code: 'UNAUTHENTICATED' });

    const other = await service.issue(userId);
    await service.revokeAll(userId);
    await assert.rejects(service.rotate(other), { code: 'UNAUTHENTICATED' });
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});

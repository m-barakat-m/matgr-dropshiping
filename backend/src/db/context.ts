import type { Db } from './db.ts';

export interface PoolClient extends Db { release(): void }
export interface Pool { connect(): Promise<PoolClient> }

export interface Context { userId?: string; merchantId?: string; storeId?: string }

/** يضبط سياق RLS داخل المعاملة فقط */
export async function setContext(db: Db, { userId, merchantId, storeId }: Context): Promise<void> {
  await db.query(
    `SELECT set_config('app.user_id', $1, true), set_config('app.merchant_id', $2, true),
            set_config('app.store_id', $3, true)`,
    [userId ?? '', merchantId ?? '', storeId ?? ''],
  );
}

export async function transaction<T>(pool: Pool, context: Context, work: (db: Db) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await setContext(client, context);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export class ConflictError extends Error {
  readonly code: 'EMAIL_TAKEN' | 'SUBDOMAIN_TAKEN';
  constructor(code: ConflictError['code']) {
    super(code);
    this.code = code;
  }
}

export const isUniqueViolation = (error: unknown, constraint: string): boolean =>
  typeof error === 'object' && error !== null
  && (error as { code?: string }).code === '23505' && (error as { constraint?: string }).constraint === constraint;

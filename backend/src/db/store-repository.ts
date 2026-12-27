import type { Db } from './db.ts';
import { ConflictError, isUniqueViolation, setContext, transaction, type Pool } from './context.ts';
import type { Permission } from '../rbac/permissions.ts';

export interface StoreRecord { id: string; name: string; subdomain: string; defaultLocale: string; currency: string }
export interface Actor { id: string; merchantId: string }
export interface Access { roles: string[]; permissions: Permission[] }

const COLUMNS = 'id, name, subdomain, default_locale AS "defaultLocale", currency';

/** المالك يُعرف من merchant_id دون صف في store_staff. يتطلب ضبط app.store_id */
async function access(db: Db, storeId: string, actor: Actor): Promise<Access | null> {
  const { rows } = await db.query(
    `WITH granted AS (
       SELECT r.id, r.key FROM roles r
        WHERE r.store_id IS NULL AND r.scope = 'store' AND r.key = 'owner'
          AND EXISTS (SELECT 1 FROM stores WHERE id = $1 AND merchant_id = $2)
       UNION
       SELECT r.id, r.key FROM store_staff s
         JOIN store_staff_roles sr ON sr.staff_id = s.id
         JOIN roles r ON r.id = sr.role_id
        WHERE s.store_id = $1 AND s.user_id = $3 AND s.accepted_at IS NOT NULL
     )
     SELECT g.key AS role, p.key AS permission FROM granted g
       LEFT JOIN role_permissions rp ON rp.role_id = g.id
       LEFT JOIN permissions p ON p.id = rp.permission_id`,
    [storeId, actor.merchantId, actor.id],
  );
  if (!rows.length) return null;
  return {
    roles: [...new Set(rows.map((row) => row.role as string))],
    permissions: [...new Set(rows.flatMap((row) => (row.permission ? [row.permission as Permission] : [])))],
  };
}

export function postgresStoreRepository(pool: Pool) {
  const context = (actor: Actor, storeId?: string) => ({ userId: actor.id, merchantId: actor.merchantId, storeId });

  return {
    async create(actor: Actor, data: Omit<StoreRecord, 'id'>): Promise<StoreRecord> {
      try {
        return await transaction(pool, context(actor), async (db) => {
          const { rows } = await db.query(
            `INSERT INTO stores (merchant_id, name, subdomain, default_locale, currency)
             VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
            [actor.merchantId, data.name, data.subdomain, data.defaultLocale, data.currency],
          );
          return rows[0] as unknown as StoreRecord;
        });
      } catch (error) {
        if (isUniqueViolation(error, 'stores_subdomain_key')) throw new ConflictError('SUBDOMAIN_TAKEN');
        throw error;
      }
    },

    /** متاجر المالك والعضو مع أدواره وصلاحياته في كل منها */
    listFor: (actor: Actor) => transaction(pool, context(actor), async (db) => {
      const { rows } = await db.query(`SELECT ${COLUMNS} FROM stores ORDER BY created_at, id`);
      const result: (StoreRecord & Access)[] = [];
      for (const store of rows as unknown as StoreRecord[]) {
        await setContext(db, context(actor, store.id));
        const granted = await access(db, store.id, actor);
        if (granted) result.push({ ...store, ...granted });
      }
      return result;
    }),

    /** null لغير العضو */
    find: (actor: Actor, storeId: string) => transaction(pool, context(actor, storeId), async (db) => {
      const granted = await access(db, storeId, actor);
      if (!granted) return null;
      const { rows } = await db.query(`SELECT ${COLUMNS} FROM stores WHERE id = $1`, [storeId]);
      return { ...(rows[0] as unknown as StoreRecord), ...granted };
    }),

    /** فحص العضوية والصلاحية داخل نفس معاملة التعديل */
    update: (actor: Actor, storeId: string, data: Pick<StoreRecord, 'name' | 'defaultLocale' | 'currency'>) =>
      transaction(pool, context(actor, storeId), async (db) => {
        const granted = await access(db, storeId, actor);
        if (!granted?.permissions.includes('settings:update')) return null;
        const { rows } = await db.query(
          `UPDATE stores SET name = $2, default_locale = $3, currency = $4 WHERE id = $1 RETURNING ${COLUMNS}`,
          [storeId, data.name, data.defaultLocale, data.currency],
        );
        return (rows[0] as unknown as StoreRecord | undefined) ?? null;
      }),

    isSubdomainTaken: (subdomain: string) => transaction(pool, {}, async (db) => {
      const { rows } = await db.query('SELECT 1 FROM app.resolve_store($1)', [subdomain]);
      return rows.length > 0;
    }),
  };
}

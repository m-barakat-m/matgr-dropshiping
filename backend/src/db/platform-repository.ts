import { transaction, type Context, type Pool } from './context.ts';

export type StoreActor = Required<Pick<Context, 'userId' | 'merchantId' | 'storeId'>>;
export type MerchantActor = Required<Pick<Context, 'userId' | 'merchantId'>>;

export interface WalletSummary {
  balance: string;
  creditLimit: string;
  availableCredit: string;
  currency: string;
}

export interface ThemeConfigRecord {
  themeSlug: string;
  draft: Record<string, unknown>;
  published: Record<string, unknown>;
  publishedAt: string | null;
}

export interface GatewayRecord {
  id: string;
  provider: string;
  mode: 'test' | 'live';
  isActive: boolean;
  verifiedAt: string | null;
  keyVersion: number;
  config: Record<string, unknown>;
}

export function postgresPlatformRepository(pool: Pool) {
  return {
    wallet: {
      getSummary: (actor: MerchantActor): Promise<WalletSummary> =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `SELECT balance::text AS "balance",
                    credit_limit::text AS "creditLimit",
                    (balance + credit_limit)::text AS "availableCredit",
                    currency
             FROM wallets WHERE merchant_id = $1`,
            [actor.merchantId],
          );
          if (!rows.length) {
            return { balance: '0.000', creditLimit: '100.000', availableCredit: '100.000', currency: 'EGP' };
          }
          const row = rows[0]!;
          return {
            balance: row.balance as string,
            creditLimit: row.creditLimit as string,
            availableCredit: row.availableCredit as string,
            currency: (row.currency as string).trim(),
          };
        }),

      createTopupRequest: (
        actor: MerchantActor,
        input: { method: 'vodafone_cash' | 'instapay'; amount: string; senderName: string; senderPhone: string; receiptImageUrl: string },
      ) =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `INSERT INTO wallet_topup_requests (merchant_id, method, amount, sender_name, sender_phone, receipt_image_url)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, method, amount::text AS "amount", status, created_at::text AS "createdAt"`,
            [actor.merchantId, input.method, input.amount, input.senderName, input.senderPhone, input.receiptImageUrl],
          );
          return rows[0]!;
        }),

      listTopupRequests: (actor: MerchantActor) =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `SELECT id, method, amount::text AS "amount", sender_name AS "senderName",
                    sender_phone AS "senderPhone", receipt_image_url AS "receiptImageUrl",
                    status, rejection_reason AS "rejectionReason", created_at::text AS "createdAt"
             FROM wallet_topup_requests
             ORDER BY created_at DESC`,
          );
          return rows;
        }),

      listTransactions: (actor: MerchantActor) =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `SELECT id::text, type, amount::text AS "amount", balance_after::text AS "balanceAfter",
                    reference_type AS "referenceType", reference_id AS "referenceId", created_at::text AS "createdAt"
             FROM wallet_transactions
             ORDER BY created_at DESC`,
          );
          return rows;
        }),
    },

    theme: {
      get: (actor: StoreActor): Promise<ThemeConfigRecord | null> =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `SELECT t.slug AS "themeSlug",
                    c.draft_values AS "draft",
                    c.config_values AS "published",
                    c.published_at::text AS "publishedAt"
             FROM store_theme_config c
             JOIN themes t ON t.id = c.theme_id
             WHERE c.store_id = $1`,
            [actor.storeId],
          );
          return (rows[0] as unknown as ThemeConfigRecord | undefined) ?? null;
        }),

      saveDraft: (actor: StoreActor, themeSlug: string, draft: Record<string, unknown>): Promise<ThemeConfigRecord> =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `INSERT INTO store_theme_config (store_id, theme_id, draft_values)
             VALUES ($1, (SELECT id FROM themes WHERE slug = $2), $3::jsonb)
             ON CONFLICT (store_id) DO UPDATE
               SET theme_id = EXCLUDED.theme_id,
                   draft_values = EXCLUDED.draft_values
             RETURNING (SELECT slug FROM themes WHERE id = theme_id) AS "themeSlug",
                       draft_values AS "draft",
                       config_values AS "published",
                       published_at::text AS "publishedAt"`,
            [actor.storeId, themeSlug, JSON.stringify(draft)],
          );
          return rows[0] as unknown as ThemeConfigRecord;
        }),

      publish: (actor: StoreActor): Promise<ThemeConfigRecord | null> =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `UPDATE store_theme_config
             SET config_values = draft_values, published_at = now()
             WHERE store_id = $1 AND draft_values <> '{}'::jsonb
             RETURNING (SELECT slug FROM themes WHERE id = theme_id) AS "themeSlug",
                       draft_values AS "draft",
                       config_values AS "published",
                       published_at::text AS "publishedAt"`,
            [actor.storeId],
          );
          return (rows[0] as unknown as ThemeConfigRecord | undefined) ?? null;
        }),
    },

    gateways: {
      list: (actor: StoreActor): Promise<GatewayRecord[]> =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `SELECT id, provider, mode, is_active AS "isActive",
                    verified_at::text AS "verifiedAt", key_version AS "keyVersion", config
             FROM store_payment_gateways
             ORDER BY created_at`,
          );
          return rows as unknown as GatewayRecord[];
        }),

      upsert: (
        actor: StoreActor,
        input: {
          provider: string;
          apiKeyEncrypted: string;
          apiSecretEncrypted: string;
          config?: Record<string, unknown>;
          mode: 'test' | 'live';
          keyVersion: number;
        },
      ): Promise<GatewayRecord> =>
        transaction(pool, actor, async (db) => {
          const { rows } = await db.query(
            `INSERT INTO store_payment_gateways (
               store_id, provider, api_key_encrypted, api_secret_encrypted, config, mode, key_version, is_active, verified_at
             )
             VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, false, NULL)
             ON CONFLICT (store_id, provider) DO UPDATE
               SET api_key_encrypted = EXCLUDED.api_key_encrypted,
                   api_secret_encrypted = EXCLUDED.api_secret_encrypted,
                   config = EXCLUDED.config,
                   mode = EXCLUDED.mode,
                   key_version = EXCLUDED.key_version,
                   is_active = false,
                   verified_at = NULL
             RETURNING id, provider, mode, is_active AS "isActive",
                       verified_at::text AS "verifiedAt", key_version AS "keyVersion", config`,
            [
              actor.storeId,
              input.provider,
              input.apiKeyEncrypted,
              input.apiSecretEncrypted,
              JSON.stringify(input.config ?? {}),
              input.mode,
              input.keyVersion,
            ],
          );
          return rows[0] as unknown as GatewayRecord;
        }),

      delete: (actor: StoreActor, gatewayId: string): Promise<boolean> =>
        transaction(pool, actor, async (db) => {
          const { rowCount } = await db.query('DELETE FROM store_payment_gateways WHERE id = $1', [gatewayId]);
          return rowCount === 1;
        }),
    },
  };
}

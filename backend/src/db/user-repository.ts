import { ConflictError, isUniqueViolation, transaction, type Pool } from './context.ts';

export interface UserRecord {
  id: string; name: string; email: string; locale: string;
  passwordHash: string | null; verified: boolean; merchantId: string;
}

const SELECT = `SELECT u.id, u.full_name AS "name", u.email::text AS "email", u.locale,
    u.password_hash AS "passwordHash", u.email_verified_at IS NOT NULL AS "verified", m.id AS "merchantId"
  FROM users u JOIN merchants m ON m.user_id = u.id WHERE u.is_active`;

export function postgresUserRepository(pool: Pool) {
  const find = (column: 'id' | 'email', value: string) => transaction(pool, {}, async (db) => {
    const { rows } = await db.query(`${SELECT} AND u.${column} = $1`, [value]);
    return (rows[0] as unknown as UserRecord | undefined) ?? null;
  });
  const update = (id: string, assignments: string, values: unknown[]) => transaction(pool, { userId: id }, async (db) => {
    const { rowCount } = await db.query(`UPDATE users SET ${assignments} WHERE id = $1`, [id, ...values]);
    return rowCount === 1;
  });

  return {
    findById: (id: string) => find('id', id),
    findByEmail: (email: string) => find('email', email),
    /** المستخدم والتاجر في معاملة واحدة. referred_by لا يتغير بعد الإدراج */
    async create(input: { name: string; email: string; locale: string; passwordHash: string; referralCode?: string }) {
      try {
        return await transaction(pool, {}, async (db) => {
          const { rows } = await db.query(
            'INSERT INTO users (email, full_name, password_hash, locale) VALUES ($1, $2, $3, $4) RETURNING id',
            [input.email, input.name, input.passwordHash, input.locale],
          );
          const id = rows[0]!.id as string;
          await db.query(
            `INSERT INTO merchants (user_id, referred_by)
             VALUES ($1, (SELECT id FROM merchants WHERE referral_code = $2))`,
            [id, input.referralCode ?? null],
          );
          return id;
        });
      } catch (error) {
        if (isUniqueViolation(error, 'users_email_key')) throw new ConflictError('EMAIL_TAKEN');
        throw error;
      }
    },
    markVerified: (id: string) => update(id, 'email_verified_at = coalesce(email_verified_at, now())', []),
    setPassword: (id: string, passwordHash: string) => update(id, 'password_hash = $2', [passwordHash]),
    updateProfile: (id: string, name: string, locale: string) => update(id, 'full_name = $2, locale = $3', [name, locale]),
  };
}

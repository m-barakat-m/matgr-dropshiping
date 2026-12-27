import type { RefreshRecord, RefreshTokenRepository } from '../auth/refresh-tokens.ts';
import type { Db } from './db.ts';

/** جدول refresh_tokens: الرمز الملغى لا يُعاد، والمستخدم يبقى لكشف إعادة الاستخدام */
export function postgresRefreshRepository(db: Db): RefreshTokenRepository {
  const revoke = async (column: 'family_id' | 'user_id', value: string) => {
    await db.query(`UPDATE refresh_tokens SET revoked_at = now() WHERE ${column} = $1 AND revoked_at IS NULL`, [value]);
  };
  return {
    async insert({ tokenHash, familyId, subjectId, expiresAt }) {
      await db.query(
        'INSERT INTO refresh_tokens (token_hash, family_id, user_id, expires_at) VALUES ($1, $2, $3, $4)',
        [tokenHash, familyId, subjectId, expiresAt],
      );
    },
    async find(tokenHash) {
      const { rows } = await db.query(
        `SELECT token_hash AS "tokenHash", family_id AS "familyId", user_id AS "subjectId",
                expires_at AS "expiresAt", used_at AS "usedAt"
           FROM refresh_tokens WHERE token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash],
      );
      return (rows[0] as unknown as RefreshRecord | undefined) ?? null;
    },
    async markUsed(tokenHash, at) {
      const { rowCount } = await db.query(
        'UPDATE refresh_tokens SET used_at = $2 WHERE token_hash = $1 AND used_at IS NULL AND revoked_at IS NULL',
        [tokenHash, at],
      );
      return rowCount === 1;
    },
    revokeFamily: (familyId) => revoke('family_id', familyId),
    revokeSubject: (subjectId) => revoke('user_id', subjectId),
  };
}

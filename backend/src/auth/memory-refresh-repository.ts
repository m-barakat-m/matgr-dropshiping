import type { RefreshRecord, RefreshTokenRepository } from './refresh-tokens.ts';

/** للتطوير والاختبار فقط، حتى تجهز جداول قاعدة البيانات */
export function memoryRefreshRepository(): RefreshTokenRepository {
  const rows = new Map<string, RefreshRecord>();
  const removeWhere = (match: (row: RefreshRecord) => boolean) => {
    for (const [hash, row] of rows) if (match(row)) rows.delete(hash);
  };
  return {
    async insert(record) { rows.set(record.tokenHash, record); },
    async find(hash) { return rows.get(hash) ?? null; },
    async markUsed(hash, at) {
      const row = rows.get(hash);
      if (!row || row.usedAt) return false;
      row.usedAt = at;
      return true;
    },
    async revokeFamily(familyId) { removeWhere((row) => row.familyId === familyId); },
    async revokeSubject(subjectId) { removeWhere((row) => row.subjectId === subjectId); },
  };
}

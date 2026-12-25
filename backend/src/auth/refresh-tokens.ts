import { createHash, randomBytes, randomUUID } from 'node:crypto';

export interface RefreshRecord {
  tokenHash: string;
  familyId: string;
  subjectId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface RefreshTokenRepository {
  insert(record: RefreshRecord): Promise<void>;
  find(tokenHash: string): Promise<RefreshRecord | null>;
  /** عملية ذرية: ترجع false إن كان الرمز مستخدماً من قبل */
  markUsed(tokenHash: string, at: Date): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  revokeSubject(subjectId: string): Promise<void>;
}

export class RefreshError extends Error {
  readonly code: 'UNAUTHENTICATED' | 'REFRESH_REUSED';
  constructor(code: RefreshError['code']) {
    super(code);
    this.code = code;
  }
}

const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const hash = (token: string): string => createHash('sha256').update(token).digest('hex');

export class RefreshTokenService {
  private readonly repository: RefreshTokenRepository;
  private readonly now: () => Date;

  constructor(repository: RefreshTokenRepository, now: () => Date = () => new Date()) {
    this.repository = repository;
    this.now = now;
  }

  async issue(subjectId: string, familyId: string = randomUUID()): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(this.now().getTime() + TTL_MS);
    await this.repository.insert({ tokenHash: hash(token), familyId, subjectId, expiresAt, usedAt: null });
    return token;
  }

  async rotate(token: string): Promise<{ subjectId: string; token: string }> {
    const record = await this.repository.find(hash(token));
    if (!record || record.expiresAt <= this.now()) throw new RefreshError('UNAUTHENTICATED');
    if (!(await this.repository.markUsed(record.tokenHash, this.now()))) {
      await this.repository.revokeFamily(record.familyId);
      throw new RefreshError('REFRESH_REUSED');
    }
    return { subjectId: record.subjectId, token: await this.issue(record.subjectId, record.familyId) };
  }

  /** تسجيل الخروج من هذه الجلسة */
  async revoke(token: string): Promise<void> {
    const record = await this.repository.find(hash(token));
    if (record) await this.repository.revokeFamily(record.familyId);
  }

  async revokeAll(subjectId: string): Promise<void> {
    await this.repository.revokeSubject(subjectId);
  }
}

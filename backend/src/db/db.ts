/** الحد الأدنى من واجهة pg (Pool أو Client) */
export interface Db {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
}

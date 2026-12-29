"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import type { PageMeta } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { EmptyState, ErrorState, LoadingState } from "@/widgets/StateViews";

export interface AdminColumn<Row> {
  key: string;
  header: string;
  render: (row: Row) => ReactNode;
  /** أعمدة ثانوية تُخفى على الشاشات الصغيرة */
  hideOnMobile?: boolean;
}

interface TableProps<Row> {
  caption: string;
  columns: AdminColumn<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  loading?: boolean;
  failure?: unknown;
  onRetry?: () => void;
  meta?: PageMeta;
  onPage?: (page: number) => void;
}

/** جدول إداري بترقيم من الخادم دون بحث أو ترتيب محلي */
export function AdminTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  loading,
  failure,
  onRetry,
  meta,
  onPage,
}: TableProps<Row>) {
  const { t } = useTranslation();

  if (failure) return <ErrorState onRetry={() => onRetry?.()} messageKey={errorKey(failure)} />;
  if (loading && rows.length === 0) return <LoadingState />;
  if (rows.length === 0) {
    // صفحة فرغت بعد إجراء (مثل قبول آخر طلب فيها) يجب أن يبقى منها طريق للرجوع
    return (
      <div className="flex flex-col gap-3">
        <EmptyState />
        {meta && onPage && meta.page > 1 && <Pagination meta={meta} onPage={onPage} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" aria-busy={loading || undefined}>
      {loading && <p role="status" className="text-sm text-muted">{t("common.loading")}</p>}
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`p-3 text-start font-bold ${column.hideOnMobile ? "hidden md:table-cell" : ""}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-t border-line align-top">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`p-3 ${column.hideOnMobile ? "hidden md:table-cell" : ""}`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {meta && onPage && <Pagination meta={meta} onPage={onPage} disabled={loading} />}
    </div>
  );
}

export function Pagination({
  meta,
  onPage,
  disabled,
}: {
  meta: PageMeta;
  onPage: (page: number) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const totalPages = Math.max(1, meta.totalPages);
  return (
    <nav aria-label={t("table.pagination")} className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="secondary" disabled={disabled || meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
        {t("table.previous")}
      </Button>
      <span>{t("table.page", { page: meta.page, total: totalPages })}</span>
      <Button variant="secondary" disabled={disabled || meta.page >= totalPages} onClick={() => onPage(meta.page + 1)}>
        {t("table.next")}
      </Button>
    </nav>
  );
}

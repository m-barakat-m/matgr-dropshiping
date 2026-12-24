"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useTable, type CellValue } from "@/hooks/useTable";
import { Button } from "./Button";
import { FormField } from "./FormField";
import { EmptyState } from "./StateViews";

export interface Column<Row> {
  key: string;
  header: string;
  value: (row: Row) => CellValue;
  /** عرض مخصص، ويبقى value للبحث والترتيب */
  render?: (row: Row) => ReactNode;
}

interface Props<Row> {
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  pageSize?: number;
}

const ariaSort = { asc: "ascending", desc: "descending" } as const;

export function DataTable<Row>({ caption, columns, rows, rowKey, pageSize = 10 }: Props<Row>) {
  const { t, i18n } = useTranslation();
  const accessors = useMemo(
    () => Object.fromEntries(columns.map((column) => [column.key, column.value])),
    [columns],
  );
  const table = useTable(rows, accessors, pageSize, i18n.language);

  return (
    <div className="flex flex-col gap-3">
      <FormField
        type="search"
        label={t("common.search")}
        value={table.query}
        onChange={(event) => table.search(event.target.value)}
      />
      <p aria-live="polite" className="text-sm text-muted">
        {t("table.results", { count: table.total })}
      </p>
      {table.total === 0 ? (
        <EmptyState />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full">
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-surface">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className="text-start"
                    aria-sort={table.sort?.key === column.key ? ariaSort[table.sort.direction] : "none"}
                  >
                    <button
                      type="button"
                      className="min-h-11 w-full px-3 text-start font-bold"
                      onClick={() => table.toggleSort(column.key)}
                    >
                      {column.header}
                      {table.sort?.key === column.key && (
                        <span aria-hidden="true">{table.sort.direction === "asc" ? " ↑" : " ↓"}</span>
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.visible.map((row) => (
                <tr key={rowKey(row)} className="border-t border-line">
                  {columns.map((column) => (
                    <td key={column.key} className="px-3 py-2">
                      {column.render ? column.render(row) : column.value(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav aria-label={caption} className="flex items-center justify-between gap-2">
        <Button variant="secondary" disabled={table.page === 1} onClick={() => table.setPage(table.page - 1)}>
          {t("table.previous")}
        </Button>
        <span>{t("table.page", { page: table.page, total: table.pageCount })}</span>
        <Button
          variant="secondary"
          disabled={table.page === table.pageCount}
          onClick={() => table.setPage(table.page + 1)}
        >
          {t("table.next")}
        </Button>
      </nav>
    </div>
  );
}

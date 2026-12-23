import { useMemo, useState } from "react";

export type CellValue = string | number;
export interface Sort {
  key: string;
  direction: "asc" | "desc";
}
export type Accessors<Row> = Record<string, (row: Row) => CellValue>;

/** ترتيب وبحث وتقسيم صفحات في المتصفح، ويُستبدل بمعاملات API عند توثيقها */
export function useTable<Row>(rows: Row[], accessors: Accessors<Row>, pageSize: number, locale: string) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    const matches = rows.filter((row) =>
      Object.values(accessors).some((get) => String(get(row)).toLocaleLowerCase(locale).includes(needle)),
    );
    const get = sort && accessors[sort.key];
    if (!sort || !get) return matches;
    const collator = new Intl.Collator(locale, { numeric: true });
    const sign = sort.direction === "asc" ? 1 : -1;
    return matches.sort((a, b) => sign * collator.compare(String(get(a)), String(get(b))));
  }, [rows, accessors, query, sort, locale]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);

  return {
    query,
    sort,
    page: current,
    pageCount,
    total: filtered.length,
    visible: filtered.slice((current - 1) * pageSize, current * pageSize),
    setPage,
    search(value: string) {
      setQuery(value);
      setPage(1);
    },
    toggleSort(key: string) {
      setSort((previous) => ({
        key,
        direction: previous?.key === key && previous.direction === "asc" ? "desc" : "asc",
      }));
      setPage(1);
    },
  };
}

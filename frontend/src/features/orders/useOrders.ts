import { useEffect, useState } from "react";
import { listOrders } from "./api";
import { filterOrders } from "./filter";
import type { Order, OrderFilter } from "./model";
import { orders as sample } from "./sample";

type Result = { key: string; orders?: Order[]; failure?: unknown };

/** دون متجر (وضع المعاينة) تُعرض البيانات التجريبية */
export function useOrders(storeId: string | undefined, filter: OrderFilter) {
  const [result, setResult] = useState<Result>();
  const [attempt, setAttempt] = useState(0);
  const { status, from, to } = filter;
  const key = [storeId, status, from, to, attempt].join("|");

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    listOrders(storeId, { status, from, to })
      .then((orders) => active && setResult({ key, orders }))
      .catch((failure: unknown) => active && setResult({ key, failure }));
    return () => {
      active = false;
    };
  }, [storeId, status, from, to, key]);

  const reload = () => setAttempt((value) => value + 1);
  if (!storeId) return { orders: filterOrders(sample, filter), reload };
  // نتيجة فلتر سابق لا تُعرض
  return result?.key === key ? { orders: result.orders, failure: result.failure, reload } : { reload };
}

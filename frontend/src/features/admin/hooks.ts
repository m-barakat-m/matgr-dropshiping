"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { ApiError, type PageMeta } from "@/lib/api";
import { useToast } from "@/widgets/Toast";
import { adminApi } from "./api";
import { sessionCodes } from "./model";

interface Loaded<T> {
  data: T;
  meta?: PageMeta;
}

interface DataState<T> {
  requestKey?: string;
  path?: string;
  data?: T;
  meta?: PageMeta;
  failure?: unknown;
}

function useSessionRedirect() {
  const router = useRouter();
  return useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && [...sessionCodes, "CSRF_INVALID"].includes(error.code)) {
        router.replace("/admin/login");
        return true;
      }
      return false;
    },
    [router],
  );
}

function useAdminData<T>(path: string | null, load: (path: string) => Promise<Loaded<T>>) {
  const [state, setState] = useState<DataState<T>>({});
  const [tick, setTick] = useState(0);
  const redirect = useSessionRedirect();
  const requestKey = path ? `${path}#${tick}` : undefined;

  useEffect(() => {
    if (!path || !requestKey) return;
    let active = true;
    load(path)
      .then(({ data, meta }) => {
        if (active) setState({ requestKey, path, data, meta });
      })
      .catch((failure: unknown) => {
        if (!active || redirect(failure)) return;
        setState({ requestKey, path, failure });
      });
    return () => {
      active = false;
    };
  }, [path, requestKey, load, redirect]);

  return {
    data: state.path === path ? state.data : undefined,
    meta: state.path === path ? state.meta : undefined,
    failure: state.requestKey === requestKey ? state.failure : undefined,
    loading: path !== null && state.requestKey !== requestKey,
    reload: useCallback(() => setTick((value) => value + 1), []),
  };
}

/** مورد واحد (كائن) من مسار أدمن */
export function useAdminResource<T>(path: string | null) {
  const load = useCallback((current: string) => adminApi.get<T>(current).then((data) => ({ data })), []);
  return useAdminData(path, load);
}

/** قائمة مرقمة من مسار أدمن */
export function useAdminPage<T>(path: string | null) {
  const load = useCallback((current: string) => adminApi.page<T[]>(current), []);
  const result = useAdminData(path, load);
  return {
    rows: result.data ?? [],
    meta: result.meta,
    failure: result.failure,
    loading: result.loading,
    reload: result.reload,
  };
}

/** ينفذ إجراءً إدارياً ويبلغ بالنتيجة، ويعيد للدخول عند انتهاء الجلسة */
export function useAdminAction() {
  const { t } = useTranslation();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (action: () => Promise<unknown>, done?: () => void) => {
      setBusy(true);
      try {
        await action();
        toast(t("common.saved"), "success");
        done?.();
        return true;
      } catch (error) {
        if (error instanceof ApiError && [...sessionCodes, "CSRF_INVALID"].includes(error.code)) {
          router.replace("/admin/login");
        } else {
          toast(t(errorKey(error)), "danger");
        }
        return false;
      } finally {
        setBusy(false);
      }
    },
    [router, t, toast],
  );

  return { busy, run };
}

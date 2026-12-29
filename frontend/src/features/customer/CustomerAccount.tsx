"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { StorefrontShell } from "@/features/storefront/StorefrontShell";
import { API_URL, ApiError, type User } from "@/lib/api";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { customerApi, type CustomerOrder } from "./api";
import { CustomerForm } from "./CustomerForm";
import { OrderList } from "./OrderList";
import { sampleOrders } from "./sample";

const signedOut = ["UNAUTHENTICATED", "TOKEN_EXPIRED", "REFRESH_REUSED", "CSRF_INVALID"];

type State =
  | { status: "loading" | "signedOut" | "error" | "noStore" }
  | { status: "ready"; user?: User; orders: CustomerOrder[] };

export function CustomerAccount({ subdomain }: { subdomain: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  // دون خادم تُعرض عينة
  const [state, setState] = useState<State>(API_URL ? { status: "loading" } : { status: "ready", orders: sampleOrders });

  const load = useCallback(async () => {
    const api = customerApi(subdomain);
    try {
      const user = await api.me();
      setState({ status: "ready", user, orders: await api.orders() });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : "";
      setState({ status: code === "STORE_NOT_FOUND" ? "noStore" : signedOut.includes(code) ? "signedOut" : "error" });
    }
  }, [subdomain]);

  useEffect(() => {
    // التحديث بعد رد الخادم وليس أثناء التأثير
    if (API_URL) void Promise.resolve().then(load);
  }, [load]);

  async function logout() {
    try {
      await customerApi(subdomain).logout();
      setState({ status: "signedOut" });
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    }
  }

  return (
    <StorefrontShell subdomain={subdomain}>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("customer.title")}</h1>
          {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        </div>
        <Link href={`/store/${encodeURIComponent(subdomain)}/track`} className="underline">{t("tracking.title")}</Link>
        {state.status === "loading" && <LoadingState />}
        {state.status === "error" && <ErrorState onRetry={() => { setState({ status: "loading" }); void load(); }} />}
        {state.status === "noStore" && <p role="alert" className="text-danger">{t("errors.STORE_NOT_FOUND")}</p>}
        {state.status === "signedOut" && <CustomerForm subdomain={subdomain} onSignedIn={() => { setState({ status: "loading" }); void load(); }} />}
        {state.status === "ready" && (
          <>
            {state.user && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>
                  <span className="font-bold">{state.user.name}</span>{" "}
                  <span dir="ltr" className="text-muted">{state.user.email}</span>
                </p>
                <Button variant="secondary" onClick={() => void logout()}>{t("auth.logout")}</Button>
              </div>
            )}
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-bold">{t("customer.orders")}</h2>
              <OrderList orders={state.orders} />
            </section>
          </>
        )}
      </div>
    </StorefrontShell>
  );
}

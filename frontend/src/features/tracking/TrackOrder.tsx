"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { StatusBadge } from "@/features/orders/OrderCells";
import { StorefrontShell } from "@/features/storefront/StorefrontShell";
import { API_URL } from "@/lib/api";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { trackOrder, type Tracking } from "./api";
import { isPhone, isStopped, orderNumber } from "./model";
import { sampleTracking } from "./sample";
import { Timeline } from "./Timeline";

export function TrackOrder({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  // دون خادم تُعرض عينة
  const [tracking, setTracking] = useState<Tracking | undefined>(API_URL ? undefined : sampleTracking);
  const locale = `${i18n.language}-u-nu-latn`;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
  const parsed = orderNumber(number);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (parsed === null || !isPhone(phone) || !API_URL) return;
    setBusy(true);
    setFailure(undefined);
    try {
      setTracking(await trackOrder(subdomain, parsed, phone.trim()));
    } catch (error) {
      setTracking(undefined);
      setFailure(errorKey(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <StorefrontShell subdomain={subdomain}>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("tracking.title")}</h1>
          {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        </div>
        <p className="text-muted">{t("tracking.help")}</p>
        <Link href={`/store/${encodeURIComponent(subdomain)}/account`} className="underline">{t("customer.title")}</Link>
        <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <FormField inputMode="numeric" dir="ltr" label={t("orders.number")} value={number}
            onChange={(event) => setNumber(event.target.value)}
            error={submitted && parsed === null ? t("tracking.invalidNumber") : undefined} />
          <FormField type="tel" autoComplete="tel" dir="ltr" label={t("tracking.phone")} value={phone}
            onChange={(event) => setPhone(event.target.value)}
            error={submitted && !isPhone(phone) ? t("tracking.invalidPhone") : undefined} />
          <Button type="submit" disabled={busy}>{t("tracking.submit")}</Button>
        </form>
        {failure && <p role="alert" className="text-danger">{t(failure)}</p>}
        <div aria-live="polite">
          {tracking && (
            <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">{t("tracking.order", { number: tracking.number })}</h2>
                <StatusBadge status={tracking.status} />
              </div>
              <p className="text-sm text-muted">
                {t("tracking.updated", { date: date.format(new Date(tracking.updatedAt)) })}
                <br />
                {t("orders.total")}: {new Intl.NumberFormat(locale, { style: "currency", currency: tracking.currency }).format(Number(tracking.total))}
              </p>
              {isStopped(tracking.status) && (
                <p className="font-bold text-danger">{t("tracking.stopped", { status: t(`orders.status.${tracking.status}`) })}</p>
              )}
              <Timeline steps={tracking.steps} date={date} />
            </section>
          )}
        </div>
      </div>
    </StorefrontShell>
  );
}

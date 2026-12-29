"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { errorKey } from "@/features/auth/errors";
import { can } from "@/features/session/permissions";
import { ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { connectGateway, listGateways, removeGateway, setGatewayActive, type Gateway } from "./api";
import { KEY_MAX, KEY_MIN, providers, sampleGateways } from "./sample";

const empty = { provider: providers[0].id as string, apiKey: "", apiSecret: "" };

/** الخادم قد يتأخر عن قبول مزود معتمد (مثل Kashier) */
function problemKey(error: unknown) {
  if (!(error instanceof ApiError)) return errorKey(error);
  if (error.code === "GATEWAY_EXISTS") return "gateways.exists";
  return error.details.some((detail) => detail.field === "provider") ? "gateways.unsupported" : errorKey(error);
}

function GatewaysContent() {
  const { t } = useTranslation();
  const toast = useToast();
  const storeId = useStoreId();
  const manageable = can(usePermissions(), "gateways:manage");
  const { data, failure, reload } = useResource(storeId, listGateways, sampleGateways);
  const [draft, setDraft] = useState(empty);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<Gateway>();
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";
  const short = (value: string) => value.trim().length < KEY_MIN;
  const problem = (value: string) => (submitted && short(value) ? t("gateways.keyTooShort", { min: KEY_MIN }) : undefined);
  const nameOf = (id: string) => providers.find((provider) => provider.id === id)?.name ?? id;

  /** في وضع المعاينة لا يُحفظ شيء */
  async function act(run: (store: string) => Promise<unknown>, done: string) {
    if (!storeId) return toast(t("gateways.notSaved"), "danger");
    setBusy(true);
    try {
      await run(storeId);
      toast(t(done), "success");
      reload();
    } catch (error) {
      toast(t(problemKey(error)), "danger");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (short(draft.apiKey) || short(draft.apiSecret)) return;
    const body = { provider: draft.provider, apiKey: draft.apiKey.trim(), apiSecret: draft.apiSecret.trim() };
    // لا تبقى الأسرار في الصفحة حتى لو فشل الحفظ
    setDraft({ ...empty, provider: draft.provider });
    setSubmitted(false);
    await act((store) => connectGateway(store, body), "gateways.saved");
  }

  const secret = (key: "apiKey" | "apiSecret") => ({
    required: true, type: "password", dir: "ltr", autoComplete: "off", maxLength: KEY_MAX,
    value: draft[key], error: problem(draft[key]),
    onChange: (event: { target: { value: string } }) => setDraft((current) => ({ ...current, [key]: event.target.value })),
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.gateways") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.gateways")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      {unavailable ? <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("gateways.unavailable")}</p>
        : failure ? <ErrorState onRetry={reload} />
        : !data ? <LoadingState /> : (
        <>
          <ul className="rounded-lg border border-line">
            {providers.map((provider) => {
              const gateway = data.find((item) => item.provider === provider.id);
              return (
                <li key={provider.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3 last:border-b-0">
                  <span dir="ltr">{provider.name}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge tone={gateway?.isActive ? "success" : "neutral"}>
                      {t(!gateway ? "gateways.disabled" : gateway.isActive ? "gateways.enabled" : "gateways.paused")}
                    </Badge>
                    {gateway && manageable && (
                      <>
                        <Button variant="secondary" disabled={busy}
                          aria-label={t(gateway.isActive ? "gateways.pauseItem" : "gateways.enableItem", { name: provider.name })}
                          onClick={() => void act((store) => setGatewayActive(store, gateway.id, !gateway.isActive), "gateways.updated")}>
                          {t(gateway.isActive ? "gateways.pause" : "gateways.enable")}
                        </Button>
                        <Button variant="secondary" disabled={busy} aria-label={t("gateways.removeItem", { name: provider.name })}
                          onClick={() => setRemoving(gateway)}>
                          {t("gateways.remove")}
                        </Button>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {manageable && (
            <form noValidate onSubmit={submit} aria-labelledby="connect-gateway" className="flex flex-col gap-3 rounded-lg border border-line p-4">
              <h2 id="connect-gateway" className="text-xl font-bold">{t("gateways.connect")}</h2>
              <FormField as="select" label={t("gateways.provider")} value={draft.provider}
                options={providers.map((provider) => ({ value: provider.id, label: provider.name }))}
                onChange={(event) => setDraft({ ...draft, provider: event.target.value })} />
              <FormField label={t("gateways.apiKey")} {...secret("apiKey")} />
              <FormField label={t("gateways.apiSecret")} {...secret("apiSecret")} />
              <Button type="submit" disabled={busy}>{t("common.save")}</Button>
            </form>
          )}
        </>
      )}
      <Modal open={removing !== undefined} title={t("gateways.removeItem", { name: nameOf(removing?.provider ?? "") })}
        onClose={() => setRemoving(undefined)}>
        <div className="flex flex-col gap-3">
          <p>{t("gateways.removeMessage")}</p>
          <Button onClick={() => {
            const id = removing?.id;
            setRemoving(undefined);
            if (id) void act((store) => removeGateway(store, id), "gateways.removed");
          }}>
            {t("gateways.remove")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function Gateways() {
  return (
    <DashboardLayout storeName={store.name} requires="gateways:read">
      <GatewaysContent />
    </DashboardLayout>
  );
}

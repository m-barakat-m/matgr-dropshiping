"use client";

import { useState } from "react";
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
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { listGateways, listProviders, removeGateway, setGatewayActive, verifyGateway, type Gateway, type Provider } from "./api";
import { ConnectGateway } from "./ConnectGateway";
import { providerNames, sampleGateways, sampleProviders, STORE_COUNTRY } from "./sample";

const loadProviders = () => listProviders();
const nameOf = (id: string) => providerNames[id] ?? id;
const known: Record<string, string> = {
  GATEWAY_EXISTS: "gateways.exists",
  NOT_VERIFIED: "gateways.notVerified",
  VERIFY_UNAVAILABLE: "gateways.verifyUnavailable",
};

function problemKey(error: unknown) {
  return (error instanceof ApiError && known[error.code]) || errorKey(error);
}

function GatewaysContent() {
  const { t } = useTranslation();
  const toast = useToast();
  const storeId = useStoreId();
  const manageable = can(usePermissions(), "gateways:manage");
  const gateways = useResource(storeId, listGateways, sampleGateways);
  const providers = useResource(storeId, loadProviders, sampleProviders);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<Gateway>();
  const failure = gateways.failure ?? providers.failure;
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";
  const offered: Provider[] | undefined = providers.data?.filter((provider) => provider.countries.includes(STORE_COUNTRY));
  const reload = () => {
    gateways.reload();
    providers.reload();
  };

  /** في وضع المعاينة لا يُحفظ شيء */
  async function act(run: (store: string) => Promise<unknown>, done: string) {
    if (!storeId) return toast(t("gateways.notSaved"), "danger");
    setBusy(true);
    try {
      await run(storeId);
      toast(t(done), "success");
      gateways.reload();
      return true;
    } catch (error) {
      toast(t(problemKey(error)), "danger");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast(t("gateways.webhookCopied"), "success");
    } catch {
      toast(t("gateways.webhookCopyFailed"), "danger");
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.gateways") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.gateways")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      {unavailable ? <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("gateways.unavailable")}</p>
        : failure ? <ErrorState onRetry={reload} />
        : !gateways.data || !offered ? <LoadingState /> : (
        <>
          <ul className="rounded-lg border border-line">
            {offered.map((provider) => {
              const gateway = gateways.data?.find((item) => item.provider === provider.id);
              const name = nameOf(provider.id);
              return (
                <li key={provider.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3 last:border-b-0">
                  <span dir="ltr">{name}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    {gateway?.mode === "test" && <Badge tone="warning">{t("gateways.modes.test")}</Badge>}
                    {gateway && !gateway.verifiedAt && <Badge tone="warning">{t("gateways.unverified")}</Badge>}
                    <Badge tone={gateway?.isActive ? "success" : "neutral"}>
                      {t(!gateway ? "gateways.disabled" : gateway.isActive ? "gateways.enabled" : "gateways.paused")}
                    </Badge>
                    {gateway && manageable && (
                      <>
                        {!gateway.verifiedAt ? (
                          <Button variant="secondary" disabled={busy} aria-label={t("gateways.verifyItem", { name })}
                            onClick={() => void act((store) => verifyGateway(store, gateway.id), "gateways.verified")}>
                            {t("gateways.verify")}
                          </Button>
                        ) : (
                          <Button variant="secondary" disabled={busy}
                            aria-label={t(gateway.isActive ? "gateways.pauseItem" : "gateways.enableItem", { name })}
                            onClick={() => void act((store) => setGatewayActive(store, gateway.id, !gateway.isActive), "gateways.updated")}>
                            {t(gateway.isActive ? "gateways.pause" : "gateways.enable")}
                          </Button>
                        )}
                        <Button variant="secondary" disabled={busy} aria-label={t("gateways.removeItem", { name })}
                          onClick={() => setRemoving(gateway)}>
                          {t("gateways.remove")}
                        </Button>
                      </>
                    )}
                  </span>
                  {gateway && (
                    <div className="flex w-full flex-wrap items-end gap-2">
                      <div className="min-w-0 flex-1">
                        <FormField readOnly dir="ltr" label={t("gateways.webhook")} value={gateway.webhookUrl}
                          onFocus={(event) => event.target.select()} />
                      </div>
                      <Button variant="secondary" aria-label={t("gateways.copyWebhookItem", { name })}
                        onClick={() => void copy(gateway.webhookUrl)}>
                        {t("gateways.copyWebhook")}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {manageable && offered.length > 0 && (
            <ConnectGateway providers={offered} busy={busy} nameOf={nameOf}
              onConnect={(run) => void act(run, "gateways.saved")} />
          )}
        </>
      )}
      <ConfirmDialog open={removing !== undefined} title={t("gateways.removeItem", { name: nameOf(removing?.provider ?? "") })}
        message={t("gateways.removeMessage")} onClose={() => setRemoving(undefined)}
        onConfirm={() => {
          const id = removing?.id;
          setRemoving(undefined);
          if (id) void act((store) => removeGateway(store, id), "gateways.removed");
        }} />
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

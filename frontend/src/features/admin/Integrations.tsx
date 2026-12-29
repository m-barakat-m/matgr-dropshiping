"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { AdminLayout } from "./AdminLayout";
import { adminApi } from "./api";
import { useAdminAction, useAdminResource } from "./hooks";
import { textWithin } from "./model";
import type { AdminCarrier, AdminPlatform } from "./types";
import { AdminTable } from "./ui";

function CarrierForm({ carrier, onDone, reload }: { carrier: AdminCarrier; onDone: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [name, setName] = useState(carrier.name);
  const [active, setActive] = useState(carrier.isActive);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validName = textWithin(name, 1, 80);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validName || !validReason) return;
    void run(
      () => adminApi.patch(`/admin/carriers/${carrier.key}`, { name: name.trim(), isActive: active, reason: reason.trim() }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField
        required
        label={t("admin.integrations.name")}
        value={name}
        error={submitted && !validName ? t("admin.invalidValue") : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t("admin.active")}
      </label>
      <FormField
        required
        label={t("admin.reason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("common.save")}</Button>
    </form>
  );
}

function PlatformForm({ platform, onDone, reload }: { platform: AdminPlatform; onDone: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [name, setName] = useState(platform.name);
  const [kind, setKind] = useState<AdminPlatform["kind"]>(platform.kind);
  const [active, setActive] = useState(platform.isActive);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validName = textWithin(name, 1, 80);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validName || !validReason) return;
    void run(
      () => adminApi.patch(`/admin/platforms/${platform.key}`, { name: name.trim(), kind, isActive: active, reason: reason.trim() }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField
        required
        label={t("admin.integrations.name")}
        value={name}
        error={submitted && !validName ? t("admin.invalidValue") : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <FormField
        as="select"
        label={t("admin.integrations.kind")}
        value={kind}
        options={[
          { value: "affiliate", label: t("admin.integrations.kinds.affiliate") },
          { value: "dropshipping", label: t("admin.integrations.kinds.dropshipping") },
        ]}
        onChange={(event) => setKind(event.target.value === "dropshipping" ? "dropshipping" : "affiliate")}
      />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t("admin.active")}
      </label>
      <FormField
        required
        label={t("admin.reason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("common.save")}</Button>
    </form>
  );
}

export function Integrations() {
  const { t } = useTranslation();
  const carriers = useAdminResource<AdminCarrier[]>("/admin/carriers");
  const platforms = useAdminResource<AdminPlatform[]>("/admin/platforms");
  const [editingCarrier, setEditingCarrier] = useState<AdminCarrier | null>(null);
  const [editingPlatform, setEditingPlatform] = useState<AdminPlatform | null>(null);

  return (
    <AdminLayout title={t("admin.nav.integrations")} description={t("admin.integrations.description")}>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t("admin.integrations.carriers")}</h2>
        {carriers.failure ? (
          <ErrorState onRetry={carriers.reload} />
        ) : carriers.loading && !carriers.data ? (
          <LoadingState />
        ) : (
          <AdminTable
            caption={t("admin.integrations.carriers")}
            columns={[
              { key: "name", header: t("admin.integrations.name"), render: (row) => <span className="font-bold">{row.name}</span> },
              { key: "key", header: t("admin.integrations.key"), render: (row) => <bdi dir="ltr">{row.key}</bdi> },
              {
                key: "state",
                header: t("admin.status"),
                render: (row) => (
                  <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? t("admin.active") : t("admin.inactive")}</Badge>
                ),
              },
              {
                key: "actions",
                header: t("admin.actions"),
                render: (row) => (
                  <Button variant="secondary" aria-label={t("admin.integrations.editItem", { name: row.name })} onClick={() => setEditingCarrier(row)}>
                    {t("admin.edit")}
                  </Button>
                ),
              },
            ]}
            rows={carriers.data ?? []}
            rowKey={(row) => row.key}
            loading={carriers.loading}
            failure={carriers.failure}
            onRetry={carriers.reload}
          />
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t("admin.integrations.platforms")}</h2>
        {platforms.failure ? (
          <ErrorState onRetry={platforms.reload} />
        ) : platforms.loading && !platforms.data ? (
          <LoadingState />
        ) : (
          <AdminTable
            caption={t("admin.integrations.platforms")}
            columns={[
              { key: "name", header: t("admin.integrations.name"), render: (row) => <span className="font-bold">{row.name}</span> },
              { key: "key", header: t("admin.integrations.key"), render: (row) => <bdi dir="ltr">{row.key}</bdi> },
              {
                key: "kind",
                header: t("admin.integrations.kind"),
                render: (row) => t(`admin.integrations.kinds.${row.kind}`),
              },
              {
                key: "state",
                header: t("admin.status"),
                render: (row) => (
                  <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? t("admin.active") : t("admin.inactive")}</Badge>
                ),
              },
              {
                key: "actions",
                header: t("admin.actions"),
                render: (row) => (
                  <Button variant="secondary" aria-label={t("admin.integrations.editItem", { name: row.name })} onClick={() => setEditingPlatform(row)}>
                    {t("admin.edit")}
                  </Button>
                ),
              },
            ]}
            rows={platforms.data ?? []}
            rowKey={(row) => row.key}
            loading={platforms.loading}
            failure={platforms.failure}
            onRetry={platforms.reload}
          />
        )}
      </section>
      <Modal open={editingCarrier !== null} title={t("admin.integrations.editTitle", { name: editingCarrier?.name ?? "" })} onClose={() => setEditingCarrier(null)}>
        {editingCarrier && <CarrierForm key={editingCarrier.key} carrier={editingCarrier} onDone={() => setEditingCarrier(null)} reload={carriers.reload} />}
      </Modal>
      <Modal open={editingPlatform !== null} title={t("admin.integrations.editTitle", { name: editingPlatform?.name ?? "" })} onClose={() => setEditingPlatform(null)}>
        {editingPlatform && <PlatformForm key={editingPlatform.key} platform={editingPlatform} onDone={() => setEditingPlatform(null)} reload={platforms.reload} />}
      </Modal>
    </AdminLayout>
  );
}

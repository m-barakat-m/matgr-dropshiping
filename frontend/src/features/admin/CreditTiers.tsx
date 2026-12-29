"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { AdminLayout } from "./AdminLayout";
import { adminApi } from "./api";
import { formatDateTime, formatMoney } from "./format";
import { useAdminAction, useAdminResource } from "./hooks";
import { isMoney, textWithin } from "./model";
import type { AdminCreditTier } from "./types";
import { AdminTable } from "./ui";

function TierForm({ tier, onDone, reload }: { tier: AdminCreditTier | null; onDone: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [minTopup, setMinTopup] = useState(tier?.minTopup ?? "");
  const [creditLimit, setCreditLimit] = useState(tier?.creditLimit ?? "");
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validMinTopup = tier !== null || isMoney(minTopup);
  const validLimit = creditLimit.trim() === "" || isMoney(creditLimit);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validMinTopup || !validLimit || !validReason) return;
    const value = tier ? tier.minTopup : minTopup.trim();
    void run(
      () =>
        adminApi.put(`/admin/credit-tiers/${encodeURIComponent(value)}`, {
          creditLimit: creditLimit.trim() === "" ? null : creditLimit.trim(),
          reason: reason.trim(),
        }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      {tier ? (
        <p className="text-sm text-muted">{t("admin.creditTiers.minTopup")}: {tier.minTopup}</p>
      ) : (
        <FormField
          required
          dir="ltr"
          inputMode="decimal"
          label={t("admin.creditTiers.minTopup")}
          value={minTopup}
          error={submitted && !validMinTopup ? t("admin.invalidValue") : undefined}
          onChange={(event) => setMinTopup(event.target.value)}
        />
      )}
      <FormField
        dir="ltr"
        inputMode="decimal"
        label={t("admin.creditTiers.limit")}
        value={creditLimit}
        error={submitted && !validLimit ? t("admin.invalidValue") : undefined}
        onChange={(event) => setCreditLimit(event.target.value)}
      />
      <p className="text-xs text-muted">{t("admin.creditTiers.emptyLimitHint")}</p>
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

export function CreditTiers() {
  const { t, i18n } = useTranslation();
  const { data, failure, loading, reload } = useAdminResource<AdminCreditTier[]>("/admin/credit-tiers");
  const [editing, setEditing] = useState<AdminCreditTier | null>(null);
  const [creating, setCreating] = useState(false);
  const rows = data ?? [];

  return (
    <AdminLayout
      title={t("admin.nav.creditTiers")}
      description={t("admin.creditTiers.description")}
      actions={<Button onClick={() => setCreating(true)}>{t("admin.creditTiers.add")}</Button>}
    >
      <AdminTable
        caption={t("admin.nav.creditTiers")}
        columns={[
          { key: "minTopup", header: t("admin.creditTiers.minTopup"), render: (row) => formatMoney(row.minTopup, i18n.language) },
          {
            key: "creditLimit",
            header: t("admin.creditTiers.limit"),
            render: (row) =>
              row.creditLimit === null ? (
                <span className="text-muted">{t("admin.creditTiers.default")}</span>
              ) : (
                formatMoney(row.creditLimit, i18n.language)
              ),
          },
          { key: "updatedAt", header: t("admin.creditTiers.updatedAt"), hideOnMobile: true, render: (row) => formatDateTime(row.updatedAt, i18n.language) },
          {
            key: "actions",
            header: t("admin.actions"),
            render: (row) => (
              <Button variant="secondary" aria-label={t("admin.creditTiers.editItem", { amount: row.minTopup })} onClick={() => setEditing(row)}>
                {t("admin.edit")}
              </Button>
            ),
          },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        loading={loading}
        failure={failure}
        onRetry={reload}
      />
      <Modal open={creating} title={t("admin.creditTiers.addTitle")} onClose={() => setCreating(false)}>
        {creating && <TierForm key="new" tier={null} onDone={() => setCreating(false)} reload={reload} />}
      </Modal>
      <Modal open={editing !== null} title={t("admin.creditTiers.editTitle", { amount: editing?.minTopup ?? "" })} onClose={() => setEditing(null)}>
        {editing && <TierForm key={editing.id} tier={editing} onDone={() => setEditing(null)} reload={reload} />}
      </Modal>
    </AdminLayout>
  );
}

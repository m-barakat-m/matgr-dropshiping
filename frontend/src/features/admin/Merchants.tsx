"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { DataTable } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { useToast } from "@/widgets/Toast";
import { AdminLayout } from "./AdminLayout";
import { isCreditLimit } from "./model";
import { merchants } from "./sample";

type Merchant = (typeof merchants)[number];

function CreditForm({ merchant, onDone }: { merchant: Merchant; onDone: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [limit, setLimit] = useState(String(merchant.creditLimit));
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!isCreditLimit(limit) || !reason.trim()) return;
    onDone();
    toast(t("admin.notSaved"), "danger");
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField required dir="ltr" inputMode="decimal" label={t("admin.creditLimit")} value={limit}
        error={submitted && !isCreditLimit(limit) ? t("admin.invalidLimit") : undefined}
        onChange={(event) => setLimit(event.target.value)} />
      <FormField required label={t("admin.reason")} value={reason}
        error={submitted && !reason.trim() ? t("auth.errors.required") : undefined}
        onChange={(event) => setReason(event.target.value)} />
      <Button type="submit">{t("common.save")}</Button>
    </form>
  );
}

export function Merchants() {
  const { t, i18n } = useTranslation();
  const [editing, setEditing] = useState<Merchant | null>(null);
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: "EGP" });

  return (
    <AdminLayout title="merchants">
      <DataTable
        caption={t("admin.merchants")}
        columns={[
          { key: "name", header: t("admin.merchant"), value: (row) => row.name },
          { key: "email", header: t("admin.email"), value: (row) => row.email, render: (row) => <span dir="ltr">{row.email}</span> },
          { key: "stores", header: t("admin.stores"), value: (row) => row.stores },
          { key: "creditLimit", header: t("admin.creditLimit"), value: (row) => row.creditLimit, render: (row) => money.format(row.creditLimit) },
          {
            key: "edit", header: t("admin.actions"), value: () => "",
            render: (row) => (
              <Button variant="secondary" aria-label={t("admin.editLimit", { name: row.name })} onClick={() => setEditing(row)}>
                {t("admin.edit")}
              </Button>
            ),
          },
        ]}
        rows={merchants}
        rowKey={(row) => row.id}
      />
      <Modal open={editing !== null} title={t("admin.editLimit", { name: editing?.name ?? "" })} onClose={() => setEditing(null)}>
        {editing && <CreditForm key={editing.id} merchant={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </AdminLayout>
  );
}

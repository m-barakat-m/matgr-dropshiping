"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FileField } from "@/widgets/FileField";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";

interface Sample {
  id: string;
  number: number;
  stock: number;
}

const rows: Sample[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(index + 1),
  number: index + 1,
  stock: (index * 7) % 40,
}));

export function Showcase() {
  const { t } = useTranslation();
  const toast = useToast();
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const columns = useMemo<Column<Sample>[]>(
    () => [
      { key: "product", header: t("showcase.product"), value: (row) => t("showcase.sample", { number: row.number }) },
      { key: "stock", header: t("showcase.stock"), value: (row) => row.stock },
    ],
    [t],
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (name.trim()) toast(t("showcase.saved"));
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 p-4">
      <h1 className="text-2xl font-bold">{t("showcase.title")}</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("showcase.form")}</h2>
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          <FormField
            label={t("showcase.storeName")}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={submitted && !name.trim() ? t("showcase.required") : undefined}
          />
          <FormField
            as="select"
            label={t("showcase.currency")}
            options={[
              { value: "EGP", label: t("showcase.currencyEgp") },
              { value: "USD", label: t("showcase.currencyUsd") },
            ]}
          />
          <FileField accept="image/*" label={t("showcase.logo")} />
          <Button type="submit">{t("showcase.save")}</Button>
        </form>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("showcase.table")}</h2>
        <DataTable caption={t("showcase.table")} columns={columns} rows={rows} rowKey={(row) => row.id} />
      </section>
    </main>
  );
}

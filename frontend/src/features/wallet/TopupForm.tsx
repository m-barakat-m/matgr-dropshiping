"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { imageError, IMAGE_TYPES } from "@/features/products/images";
import { Button } from "@/widgets/Button";
import { FileField } from "@/widgets/FileField";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { requestTopup } from "./api";
import { invalidTopup, topupMethods, type TopupDraft, type TopupMethod } from "./model";

const empty: TopupDraft = { method: "vodafone_cash", amount: "", senderName: "", senderPhone: "" };

/** connected كاذبة في وضع المعاينة، فلا يُرسل شيء */
export function TopupForm({ connected, onSent }: { connected: boolean; onSent: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [draft, setDraft] = useState(empty);
  const [receipt, setReceipt] = useState<File>();
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);

  const invalid = submitted ? invalidTopup(draft) : [];
  const receiptProblem = receipt ? imageError([receipt]) : "required";
  const field = (key: "amount" | "senderName" | "senderPhone") => ({
    required: true,
    value: draft[key],
    error: invalid.includes(key) ? t(`wallet.errors.${key}`) : undefined,
    onChange: (event: { target: { value: string } }) => setDraft((current) => ({ ...current, [key]: event.target.value })),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalidTopup(draft).length || !receipt || receiptProblem) return;
    if (!connected) return toast(t("wallet.notConnected"), "danger");
    setBusy(true);
    try {
      await requestTopup(
        { ...draft, amount: draft.amount.trim(), senderName: draft.senderName.trim(), senderPhone: draft.senderPhone.trim() },
        receipt,
      );
      toast(t("wallet.sent"), "success");
      setDraft(empty);
      setReceipt(undefined);
      setSubmitted(false);
      setRound((value) => value + 1);
      onSent();
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-3 rounded-lg border border-line p-4">
      <h2 className="text-xl font-bold">{t("wallet.topup")}</h2>
      <FormField as="select" label={t("wallet.method")} value={draft.method}
        options={topupMethods.map((value) => ({ value, label: t(`wallet.methods.${value}`) }))}
        onChange={(event) => setDraft((current) => ({ ...current, method: event.target.value as TopupMethod }))} />
      <FormField inputMode="decimal" dir="ltr" label={t("wallet.amount")} {...field("amount")} />
      <FormField label={t("wallet.senderName")} {...field("senderName")} />
      <FormField type="tel" dir="ltr" label={t("wallet.senderPhone")} {...field("senderPhone")} />
      <FileField key={round} label={t("wallet.receipt")} accept={IMAGE_TYPES.join(",")}
        onChange={(event) => setReceipt(event.target.files?.[0])} />
      {submitted && receiptProblem && (
        <p role="alert" className="text-sm text-danger">
          {t(receiptProblem === "required" ? "wallet.errors.receipt" : `products.errors.${receiptProblem}`)}
        </p>
      )}
      <Button type="submit" disabled={busy}>{t("wallet.send")}</Button>
    </form>
  );
}

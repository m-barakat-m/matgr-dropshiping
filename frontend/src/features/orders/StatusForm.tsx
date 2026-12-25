"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { cancelActors, cancelReasons, nextStatuses, type OrderStatus, type StatusChange } from "./model";

interface Props {
  current: OrderStatus;
  canCancel: boolean;
  busy: boolean;
  onSave: (change: StatusChange) => void;
}

export function StatusForm({ current, canCancel, busy, onSave }: Props) {
  const { t } = useTranslation();
  const options = nextStatuses(current, canCancel);
  const [status, setStatus] = useState<OrderStatus>(options[0]!);
  const [cancelledBy, setCancelledBy] = useState<(typeof cancelActors)[number]>("customer");
  const [cancelReason, setCancelReason] = useState<(typeof cancelReasons)[number]>("unreachable");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(status === "cancelled" ? { status, cancelledBy, cancelReason } : { status });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <FormField as="select" label={t("orders.newStatus")} value={status}
        onChange={(event) => setStatus(event.target.value as OrderStatus)}
        options={options.map((value) => ({ value, label: t(`orders.status.${value}`) }))} />
      {status === "cancelled" && (
        <>
          <FormField as="select" label={t("orders.cancelledBy")} value={cancelledBy}
            onChange={(event) => setCancelledBy(event.target.value as typeof cancelledBy)}
            options={cancelActors.map((value) => ({ value, label: t(`orders.actor.${value}`) }))} />
          <FormField as="select" label={t("orders.cancelReason")} value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value as typeof cancelReason)}
            options={cancelReasons.map((value) => ({ value, label: t(`orders.reason.${value}`) }))} />
        </>
      )}
      <Button type="submit" disabled={busy}>{t("team.save")}</Button>
    </form>
  );
}

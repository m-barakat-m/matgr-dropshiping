"use client";

import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { reliability, type CustomerHistory, type ReliabilityLevel } from "./reliability";
import type { Order, OrderStatus } from "./sample";

const statusTones: Record<OrderStatus, BadgeTone> = {
  pending: "warning", confirmed: "neutral", shipped: "neutral", delivered: "success", returned: "danger", cancelled: "danger",
};
const levelTones: Record<ReliabilityLevel, BadgeTone> = { new: "neutral", good: "success", medium: "warning", risk: "danger" };

export const statuses = Object.keys(statusTones) as OrderStatus[];

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  return <Badge tone={statusTones[status]}>{t(`orders.status.${status}`)}</Badge>;
}

export function CustomerCell({ customer }: { customer: Order["customer"] }) {
  const { t } = useTranslation();
  if (!customer) return <Badge tone="warning">{t("orders.locked")}</Badge>;
  return (
    <span className="flex flex-col">
      <span>{customer.name}</span>
      <span dir="ltr" className="text-start text-sm text-muted">{customer.phone}</span>
    </span>
  );
}

export function ReliabilityIndicator({ history }: { history: CustomerHistory }) {
  const { t } = useTranslation();
  const { level } = reliability(history);
  const { confirmed, unconfirmed, received, refused } = history;
  return (
    <span className="flex flex-col items-start gap-1">
      <Badge tone={levelTones[level]}>{t(`reliability.level.${level}`)}</Badge>
      {confirmed + unconfirmed > 0 && (
        <span className="whitespace-nowrap text-sm text-muted">
          {t("reliability.confirmed", { done: confirmed, total: confirmed + unconfirmed })}
        </span>
      )}
      {received + refused > 0 && (
        <span className="whitespace-nowrap text-sm text-muted">
          {t("reliability.received", { done: received, total: received + refused })}
        </span>
      )}
    </span>
  );
}

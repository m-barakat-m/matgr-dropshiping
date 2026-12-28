"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Icon } from "@/widgets/Icon";
import { ReliabilityDots } from "./ReliabilityDots";
import { reliability, type CustomerHistory } from "./reliability";
import type { Order, OrderStatus } from "./model";

const statusTones: Record<OrderStatus, BadgeTone> = {
  pending: "warning", confirmed: "neutral", processing: "neutral", shipped: "neutral", delivered: "success", returned: "danger", cancelled: "danger", refunded: "danger",
};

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
  const { level, dots, score } = reliability(history);
  const { confirmed, unconfirmed, received, refused } = history;
  const label = [
    t(`reliability.level.${level}`),
    score === undefined ? "" : t("reliability.score", { score }),
    confirmed + unconfirmed > 0 ? t("reliability.confirmed", { done: confirmed, total: confirmed + unconfirmed }) : "",
    received + refused > 0 ? t("reliability.received", { done: received, total: received + refused }) : "",
  ].filter(Boolean).join(" | ");
  return (
    <span className="inline-flex items-center gap-1">
      <ReliabilityDots level={level} filled={dots} label={label} />
      <Link href="/dashboard/help/reliability" aria-label={t("reliability.helpLink")}
        className="inline-flex size-11 items-center justify-center rounded-md text-primary hover:bg-surface print:hidden">
        <Icon name="chevron" className="size-4 -rotate-90 rtl:rotate-90" />
      </Link>
    </span>
  );
}

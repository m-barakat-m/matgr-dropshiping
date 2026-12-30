"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { AdminLayout } from "./AdminLayout";
import { adminApi, withQuery } from "./api";
import { formatDateTime } from "./format";
import { useAdminAction, useAdminPage, useAdminResource } from "./hooks";
import { textWithin } from "./model";
import { canSeeItem } from "./navigation";
import { useAdmin } from "./session";
import type { AdminNotification, AdminStore } from "./types";
import { AdminTable } from "./ui";

type StoreList = AdminStore[];

function SendForm({
  stores,
  onDone,
  reload,
}: {
  stores: StoreList;
  onDone: () => void;
  reload: () => void;
}) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [type, setType] = useState("admin.message");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validStore = storeId.length > 0;
  const validType = textWithin(type, 2, 60);
  const validTitle = textWithin(title, 1, 160);
  const validMessage = textWithin(message, 1, 1000);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validStore || !validType || !validTitle || !validMessage) return;
    void run(
      () =>
        adminApi.post("/admin/notifications", {
          storeId,
          type: type.trim(),
          title: title.trim(),
          message: message.trim(),
        }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField
        as="select"
        required
        label={t("admin.store")}
        value={storeId}
        options={stores.map((store) => ({ value: store.id, label: `${store.name} (${store.subdomain})` }))}
        error={submitted && !validStore ? t("auth.errors.required") : undefined}
        onChange={(event) => setStoreId(event.target.value)}
      />
      <FormField
        required
        dir="ltr"
        label={t("admin.notifications.type")}
        value={type}
        error={submitted && !validType ? t("admin.invalidValue") : undefined}
        onChange={(event) => setType(event.target.value)}
      />
      <FormField
        required
        label={t("admin.notifications.notificationTitle")}
        value={title}
        error={submitted && !validTitle ? t("admin.invalidValue") : undefined}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div className="flex flex-col gap-1">
        <label htmlFor="admin-notification-message">{t("admin.notifications.message")}</label>
        <textarea
          id="admin-notification-message"
          rows={4}
          className="rounded-md border border-input bg-bg p-3"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
        {submitted && !validMessage && <p role="alert" className="text-sm text-danger">{t("admin.invalidValue")}</p>}
      </div>
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("admin.notifications.send")}</Button>
    </form>
  );
}

const typeKey = (type: string) => `admin.notificationTypes.${type.replaceAll(".", "_")}`;

export function Notifications() {
  const { t, i18n } = useTranslation();
  const admin = useAdmin();
  // الإرسال في الخادم يتطلب إدارة المتاجر أو التجار، أما القراءة فأوسع
  const canSend = canSeeItem(admin.permissions, {
    key: "notifications",
    href: "/admin/notifications",
    icon: "share",
    permissions: ["admin:stores", "admin:merchants"],
  });
  const [page, setPage] = useState(1);
  const [storeFilter, setStoreFilter] = useState("");
  const [typeDraft, setTypeDraft] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sending, setSending] = useState(false);

  // من لا يملك قراءة المتاجر (مثل billing_admin) لا نطلب القائمة له، والخادم يعيد storeName مع الإشعار
  const canListStores = canSeeItem(admin.permissions, {
    key: "stores",
    href: "/admin/stores",
    icon: "box",
    permissions: ["admin:stores", "admin:stores:read"],
  });
  const storesResource = useAdminResource<StoreList>(canListStores ? withQuery("/admin/stores", { limit: 100 }) : null);
  const stores = storesResource.data ?? [];
  const storeName = (id: string) => stores.find((store) => store.id === id)?.name ?? id;

  const path = withQuery("/admin/notifications", { page, limit: 20, storeId: storeFilter, type: typeFilter });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminNotification>(path);

  function applyFilter(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setTypeFilter(typeDraft.trim());
  }

  return (
    <AdminLayout
      title={t("admin.nav.notifications")}
      description={t("admin.notifications.description")}
      actions={
        canSend ? (
          <Button onClick={() => setSending(true)} disabled={stores.length === 0}>{t("admin.notifications.send")}</Button>
        ) : undefined
      }
    >
      <form role="search" onSubmit={applyFilter} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField
          as="select"
          label={t("admin.store")}
          value={storeFilter}
          options={[
            { value: "", label: t("admin.all") },
            ...stores.map((store) => ({ value: store.id, label: store.name })),
          ]}
          onChange={(event) => {
            setStoreFilter(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          type="search"
          label={t("admin.notifications.type")}
          value={typeDraft}
          onChange={(event) => setTypeDraft(event.target.value)}
        />
        <Button type="submit">{t("common.search")}</Button>
        <Button
          variant="secondary"
          onClick={() => {
            setStoreFilter("");
            setTypeDraft("");
            setTypeFilter("");
            setPage(1);
          }}
        >
          {t("admin.reset")}
        </Button>
      </form>
      <AdminTable
        caption={t("admin.nav.notifications")}
        columns={[
          { key: "createdAt", header: t("admin.date"), render: (row) => formatDateTime(row.createdAt, i18n.language) },
          { key: "store", header: t("admin.store"), render: (row) => row.storeName ?? storeName(row.storeId) },
          { key: "type", header: t("admin.notifications.type"), render: (row) => t(typeKey(row.type), { defaultValue: row.type }) },
          {
            key: "content",
            header: t("admin.notifications.content"),
            render: (row) => {
              const title = typeof row.payload.title === "string" ? row.payload.title : "";
              const message = typeof row.payload.message === "string" ? row.payload.message : "";
              return (
                <span className="flex max-w-md flex-col gap-1">
                  {title && <span className="font-bold">{title}</span>}
                  {message && <span className="text-sm">{message}</span>}
                  {!title && !message && (
                    <span dir="ltr" className="break-all text-xs text-muted">{JSON.stringify(row.payload)}</span>
                  )}
                </span>
              );
            },
          },
          {
            key: "read",
            header: t("admin.notifications.readState"),
            render: (row) => (
              <Badge tone={row.readAt ? "neutral" : "warning"}>
                {row.readAt ? t("admin.notifications.read") : t("admin.notifications.unread")}
              </Badge>
            ),
          },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        loading={loading}
        failure={failure}
        onRetry={reload}
        meta={meta}
        onPage={setPage}
      />
      <Modal open={sending} title={t("admin.notifications.sendTitle")} onClose={() => setSending(false)}>
        {sending && <SendForm stores={stores} onDone={() => setSending(false)} reload={reload} />}
      </Modal>
    </AdminLayout>
  );
}

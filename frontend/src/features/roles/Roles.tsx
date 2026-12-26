"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { Tabs } from "@/widgets/Tabs";
import { useToast } from "@/widgets/Toast";
import { createRole, deleteRole, updateRole } from "./api";
import { groupPermissions, permissionKey, type Role } from "./model";
import { RoleForm } from "./RoleForm";
import { useRoles } from "./useRoles";

function RolesList({ roles, storeId, reload }: { roles: Role[]; storeId: string | undefined; reload: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const own = usePermissions();
  const manage = can(own, "roles:manage");
  const [key, setKey] = useState("general_manager");
  const [editing, setEditing] = useState<{ role?: Role }>();
  const [deleting, setDeleting] = useState<Role>();
  const [busy, setBusy] = useState(false);
  // اسم أدوار النظام يُترجم بالمفتاح، والمخصصة باسمها
  const roleName = (role: Role) => (role.isSystem ? t(`roles.${role.key}`) : (role.name ?? role.key));
  const current = roles.find((role) => role.key === key) ?? roles[0]!;

  async function change(action: (storeId: string) => Promise<unknown>) {
    const close = () => {
      setEditing(undefined);
      setDeleting(undefined);
    };
    if (!storeId) {
      close();
      return toast(t("rolesPage.notConnected"), "danger");
    }
    setBusy(true);
    try {
      await action(storeId);
      toast(t("rolesPage.saved"), "success");
      reload();
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    } finally {
      // النافذة تغطي الرسالة فتُغلق
      close();
      setBusy(false);
    }
  }

  const single = (
    <div className="flex flex-col gap-4">
      <div className="max-w-sm">
        <FormField as="select" label={t("rolesPage.role")} value={current.key} onChange={(event) => setKey(event.target.value)}
          options={roles.map((role) => ({ value: role.key, label: roleName(role) }))} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{t(current.isSystem ? "rolesPage.system" : "rolesPage.custom")}</Badge>
        <span>{t("rolesPage.count", { count: current.permissions.length })}</span>
        {manage && !current.isSystem && (
          <>
            <Button variant="secondary" onClick={() => setEditing({ role: current })}>{t("rolesPage.edit")}</Button>
            <Button variant="secondary" onClick={() => setDeleting(current)}>{t("rolesPage.delete")}</Button>
          </>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {groupPermissions().map(([group, list]) => (
          <section key={group} className="rounded-lg border border-line p-3">
            <h2 className="mb-2 font-bold">{t(`permissionGroups.${group}`)}</h2>
            <ul className="flex flex-col gap-1">
              {list.map((permission) => {
                const granted = current.permissions.includes(permission);
                return (
                  <li key={permission} className={granted ? "" : "text-muted"}>
                    <span aria-hidden="true">{granted ? "✓ " : "✗ "}</span>
                    {t(permissionKey(permission))}
                    <span className="sr-only">: {t(granted ? "rolesPage.allowed" : "rolesPage.denied")}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );

  const matrix = (
    <div className="relative max-h-[70dvh] overflow-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label={t("rolesPage.compare")}>
      <table className="w-full text-sm">
        <caption className="sr-only">{t("rolesPage.compare")}</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky top-0 start-0 z-20 bg-surface px-3 py-2 text-start">{t("rolesPage.permission")}</th>
            {roles.map((role) => (
              <th key={role.key} scope="col" className="sticky top-0 z-10 min-w-24 bg-surface px-2 py-2">{roleName(role)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groupPermissions().flatMap(([, list]) => list).map((permission) => (
            <tr key={permission} className="border-t border-line">
              <th scope="row" className="sticky start-0 bg-bg px-3 py-2 text-start font-normal">{t(permissionKey(permission))}</th>
              {roles.map((role) => {
                const granted = role.permissions.includes(permission);
                return (
                  <td key={role.key} className={`text-center ${granted ? "text-success" : "text-muted"}`}>
                    <span aria-hidden="true">{granted ? "✓" : "-"}</span>
                    <span className="sr-only">{t(granted ? "rolesPage.allowed" : "rolesPage.denied")}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.roles") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.roles")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        {manage && <Button onClick={() => setEditing({})}>{t("rolesPage.create")}</Button>}
      </div>
      <p className="text-muted">{t("rolesPage.help")}</p>
      <Tabs label={t("nav.roles")} items={[
        { key: "single", title: t("rolesPage.single"), content: single },
        { key: "compare", title: t("rolesPage.compare"), content: matrix },
      ]} />

      <Modal open={Boolean(editing)} title={t(editing?.role ? "rolesPage.edit" : "rolesPage.create")} onClose={() => setEditing(undefined)}>
        {editing && (
          <RoleForm initial={editing.role} roles={roles} busy={busy} own={own} roleName={roleName}
            onSave={(name, permissions) => void change((id) => editing.role
              ? updateRole(id, editing.role.id, { name, permissions })
              : createRole(id, { name, permissions }))} />
        )}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title={t("rolesPage.delete")}
        message={deleting ? t("rolesPage.deleteMessage", { name: roleName(deleting) }) : ""}
        onClose={() => setDeleting(undefined)} onConfirm={() => deleting && void change((id) => deleteRole(id, deleting.id))} />
    </div>
  );
}

function RolesContent() {
  const storeId = useStoreId();
  const { roles, failure, reload } = useRoles(storeId);
  if (failure) return <ErrorState onRetry={reload} />;
  if (!roles) return <LoadingState />;
  return <RolesList roles={roles} storeId={storeId} reload={reload} />;
}

export function Roles() {
  return (
    <DashboardLayout storeName={store.name} requires="staff:read">
      <RolesContent />
    </DashboardLayout>
  );
}

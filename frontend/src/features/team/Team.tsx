"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { CheckboxGroup } from "@/widgets/CheckboxGroup";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { DataTable, type Column } from "@/widgets/DataTable";
import { Modal } from "@/widgets/Modal";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getTeam, inviteMember, removeMember, revokeInvitation, setMemberRoles, type Invitation, type Member, type TeamData } from "./api";
import { InviteForm } from "./InviteForm";
import { sampleTeam } from "./sample";

interface Removal {
  message: string;
  action: (storeId: string) => Promise<unknown>;
}

function TeamView({ data, reload }: { data: TeamData; reload: () => void }) {
  const { t, i18n } = useTranslation();
  const storeId = useStoreId();
  const own = usePermissions();
  const { busy, run } = useAction(storeId, reload);
  const [link, setLink] = useState<string>();
  const [editing, setEditing] = useState<{ member: Member; roleIds: string[] }>();
  const [removing, setRemoving] = useState<Removal>();
  const date = new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, { dateStyle: "medium", timeZone: "Africa/Cairo" });

  const roleName = (key: string) => {
    const role = data.roles.find((item) => item.key === key);
    return role && !role.isSystem ? (role.name ?? key) : t(`roles.${key}`, { defaultValue: key });
  };
  // المالك لا يُمنح بدعوة ولا بتعديل
  const options = data.roles.filter((role) => role.key !== "owner").map((role) => ({ value: role.id, label: roleName(role.key) }));
  const names = (keys: string[]) => keys.map(roleName).join(" ");
  const badges = (keys: string[]) => (
    <span className="flex flex-wrap gap-1">
      {keys.map((key) => <Badge key={key}>{roleName(key)}</Badge>)}
    </span>
  );

  const memberColumns: Column<Member>[] = [
    {
      key: "name",
      header: t("team.member"),
      value: (row) => `${row.name} ${row.email}`,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-bold">{row.name}</span>
          <span dir="ltr" className="text-start text-sm text-muted">{row.email}</span>
        </span>
      ),
    },
    { key: "roles", header: t("team.roles"), value: (row) => names(row.roles), render: (row) => badges(row.roles) },
    {
      key: "actions",
      header: t("team.actions"),
      value: () => "",
      // المالك لا يُعدَّل ولا يُزال من هنا
      render: (row) => row.roles.includes("owner") ? null : (
        <span className="flex flex-wrap gap-2">
          {can(own, "staff:update") && (
            <Button variant="secondary" onClick={() => setEditing({
              member: row,
              roleIds: data.roles.filter((role) => row.roles.includes(role.key)).map((role) => role.id),
            })}>
              {t("team.editRoles")}
            </Button>
          )}
          {can(own, "staff:remove") && (
            <Button variant="secondary" onClick={() => setRemoving({
              message: t("team.removeMessage", { name: row.name }),
              action: (id) => removeMember(id, row.userId),
            })}>
              {t("team.remove")}
            </Button>
          )}
        </span>
      ),
    },
  ];

  const invitationColumns: Column<Invitation>[] = [
    { key: "email", header: t("auth.fields.email"), value: (row) => row.email ?? t("team.byLink") },
    { key: "roles", header: t("team.roles"), value: (row) => names(row.roles), render: (row) => badges(row.roles) },
    { key: "expires", header: t("team.expires"), value: (row) => row.expiresAt, render: (row) => date.format(new Date(row.expiresAt)) },
    {
      key: "actions",
      header: t("team.actions"),
      value: () => "",
      render: (row) => can(own, "staff:invite") && (
        <Button variant="secondary" onClick={() => setRemoving({
          message: t("team.revokeMessage", { email: row.email ?? t("team.byLink") }),
          action: (id) => revokeInvitation(id, row.id),
        })}>
          {t("team.revoke")}
        </Button>
      ),
    },
  ];

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("team.members")}</h2>
        <DataTable caption={t("team.members")} columns={memberColumns} rows={data.members} rowKey={(row) => row.userId} />
      </section>

      {can(own, "staff:invite") && (
        <InviteForm options={options} busy={busy} link={link}
          onInvite={(roleIds, email) => void run(async (id) => setLink((await inviteMember(id, roleIds, email)).inviteUrl))} />
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("team.pending")}</h2>
        <DataTable caption={t("team.pending")} columns={invitationColumns} rows={data.invitations} rowKey={(row) => row.id} />
      </section>

      <Modal open={Boolean(editing)} title={t("team.editRoles")} onClose={() => setEditing(undefined)}>
        {editing && (
          <div className="flex flex-col gap-3">
            <CheckboxGroup legend={editing.member.name} options={options} selected={editing.roleIds}
              onChange={(roleIds) => setEditing({ ...editing, roleIds })}
              error={editing.roleIds.length === 0 ? t("team.rolesRequired") : undefined} />
            <Button disabled={busy || editing.roleIds.length === 0}
              onClick={() => void run((id) => setMemberRoles(id, editing.member.userId, editing.roleIds), () => setEditing(undefined))}>
              {t("team.save")}
            </Button>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(removing)} title={t("common.confirm")} message={removing?.message ?? ""}
        onClose={() => setRemoving(undefined)}
        onConfirm={() => { if (removing) void run(removing.action, () => setRemoving(undefined)); }} />
    </>
  );
}

function TeamContent() {
  const { t } = useTranslation();
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId, getTeam, sampleTeam);

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.team") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.team")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      {failure ? <ErrorState onRetry={reload} /> : data ? <TeamView data={data} reload={reload} /> : <LoadingState />}
    </div>
  );
}

export function Team() {
  return (
    <DashboardLayout storeName={store.name} requires="staff:read">
      <TeamContent />
    </DashboardLayout>
  );
}

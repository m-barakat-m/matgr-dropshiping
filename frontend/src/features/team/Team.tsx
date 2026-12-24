"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { CheckboxGroup } from "@/widgets/CheckboxGroup";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { useToast } from "@/widgets/Toast";
import { validateInvite } from "./invite";
import { invitations, members, roleKeys, type Member } from "./sample";

type Invitation = (typeof invitations)[number];

export function Team() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [editing, setEditing] = useState<{ member: Member; roles: string[] }>();
  const [removing, setRemoving] = useState<{ message: string }>();
  const errors = validateInvite(email, roles);
  const date = new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, { dateStyle: "medium", timeZone: "UTC" });
  const options = roleKeys.map((role) => ({ value: role, label: t(`roles.${role}`) }));
  const names = (keys: string[]) => keys.map((key) => t(`roles.${key}`)).join(" ");
  const badges = (keys: string[]) => (
    <span className="flex flex-wrap gap-1">
      {keys.map((key) => <Badge key={key}>{t(`roles.${key}`)}</Badge>)}
    </span>
  );
  const notConnected = () => toast(t("team.notConnected"), "danger");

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
          <Button variant="secondary" onClick={() => setEditing({ member: row, roles: row.roles })}>
            {t("team.editRoles")}
          </Button>
          <Button variant="secondary" onClick={() => setRemoving({ message: t("team.removeMessage", { name: row.name }) })}>
            {t("team.remove")}
          </Button>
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
      render: (row) => (
        <Button variant="secondary" onClick={() => setRemoving({ message: t("team.revokeMessage", { email: row.email ?? t("team.byLink") }) })}>
          {t("team.revoke")}
        </Button>
      ),
    },
  ];

  function invite(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!errors.email && !errors.roles) notConnected();
  }

  return (
    <DashboardLayout storeName={store.name} requires="staff:read">
      <div className="flex flex-col gap-6 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.team") }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("nav.team")}</h1>
          <Badge tone="warning">{t("dashboard.sample")}</Badge>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("team.members")}</h2>
          <DataTable caption={t("team.members")} columns={memberColumns} rows={members} rowKey={(row) => row.id} />
        </section>

        <form noValidate onSubmit={invite} className="flex max-w-2xl flex-col gap-3 rounded-lg border border-line p-4">
          <h2 className="text-xl font-bold">{t("team.invite")}</h2>
          <p className="text-sm text-muted">{t("team.inviteHelp")}</p>
          <FormField type="email" dir="ltr" label={t("team.emailOptional")} value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={submitted && errors.email ? t("auth.errors.email") : undefined} />
          <CheckboxGroup legend={t("team.roles")} options={options} selected={roles} onChange={setRoles}
            error={submitted && errors.roles ? t("team.rolesRequired") : undefined} />
          <Button type="submit">{t("team.send")}</Button>
        </form>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("team.pending")}</h2>
          <DataTable caption={t("team.pending")} columns={invitationColumns} rows={invitations} rowKey={(row) => row.id} />
        </section>
      </div>

      <Modal open={Boolean(editing)} title={t("team.editRoles")} onClose={() => setEditing(undefined)}>
        {editing && (
          <div className="flex flex-col gap-3">
            <CheckboxGroup legend={editing.member.name} options={options} selected={editing.roles}
              onChange={(next) => setEditing({ ...editing, roles: next })}
              error={editing.roles.length === 0 ? t("team.rolesRequired") : undefined} />
            <Button disabled={editing.roles.length === 0} onClick={() => { setEditing(undefined); notConnected(); }}>
              {t("team.save")}
            </Button>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(removing)} title={t("common.confirm")} message={removing?.message ?? ""}
        onClose={() => setRemoving(undefined)} onConfirm={() => { setRemoving(undefined); notConnected(); }} />
    </DashboardLayout>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { CheckboxGroup } from "@/widgets/CheckboxGroup";
import { FormField } from "@/widgets/FormField";
import { canGrant, groupPermissions, permissionKey, type Role } from "./model";

interface Props {
  initial?: Role;
  roles: Role[];
  busy: boolean;
  own: readonly string[] | undefined;
  roleName: (role: Role) => string;
  onSave: (name: string, permissions: string[]) => void;
}

export function RoleForm({ initial, roles, busy, own, roleName, onSave }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? "");
  const [selected, setSelected] = useState<string[]>([...(initial?.permissions ?? [])]);
  const [submitted, setSubmitted] = useState(false);

  function copyFrom(key: string) {
    const source = roles.find((role) => role.key === key);
    if (source) setSelected(source.permissions.filter((permission) => canGrant(own, permission)));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (name.trim() && selected.length > 0) onSave(name.trim(), selected);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField label={t("rolesPage.name")} value={name} onChange={(event) => setName(event.target.value)}
        error={submitted && !name.trim() ? t("auth.errors.required") : undefined} />
      <FormField as="select" label={t("rolesPage.copyFrom")} defaultValue="" onChange={(event) => copyFrom(event.target.value)}
        options={[{ value: "", label: t("rolesPage.choose") },
          ...roles.filter((role) => role.key !== "owner").map((role) => ({ value: role.key, label: roleName(role) }))]} />
      {groupPermissions().map(([group, list]) => {
        const grantable = list.filter((permission) => canGrant(own, permission));
        return grantable.length === 0 ? null : (
          <CheckboxGroup key={group} legend={t(`permissionGroups.${group}`)}
            options={grantable.map((permission) => ({ value: permission, label: t(permissionKey(permission)) }))}
            selected={selected.filter((permission) => list.includes(permission))}
            onChange={(next) => setSelected([...selected.filter((permission) => !list.includes(permission)), ...next])} />
        );
      })}
      {submitted && selected.length === 0 && <p role="alert" className="text-sm text-danger">{t("rolesPage.permissionRequired")}</p>}
      <Button type="submit" disabled={busy}>{t("team.save")}</Button>
    </form>
  );
}

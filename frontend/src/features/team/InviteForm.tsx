import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { CheckboxGroup } from "@/widgets/CheckboxGroup";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { validateInvite } from "./invite";

interface Props {
  options: { value: string; label: string }[];
  busy: boolean;
  /** رابط الدعوة الأخيرة */
  link?: string;
  onInvite: (roleIds: string[], email?: string) => void;
}

export function InviteForm({ options, busy, link, onInvite }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const errors = validateInvite(email, roleIds);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!errors.email && !errors.roles) onInvite(roleIds, email.trim() || undefined);
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast(t("referral.copied"), "success");
    } catch {
      toast(t("referral.copyFailed"), "danger");
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-2xl flex-col gap-3 rounded-lg border border-line p-4">
      <h2 className="text-xl font-bold">{t("team.invite")}</h2>
      <p className="text-sm text-muted">{t("team.inviteHelp")}</p>
      <FormField type="email" dir="ltr" label={t("team.emailOptional")} value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={submitted && errors.email ? t("auth.errors.email") : undefined} />
      <CheckboxGroup legend={t("team.roles")} options={options} selected={roleIds} onChange={setRoleIds}
        error={submitted && errors.roles ? t("team.rolesRequired") : undefined} />
      <Button type="submit" disabled={busy}>{t("team.send")}</Button>
      {link && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <FormField readOnly dir="ltr" label={t("team.link")} value={link} />
          <Button variant="secondary" onClick={() => void copy(link)}>{t("referral.copy")}</Button>
        </div>
      )}
    </form>
  );
}

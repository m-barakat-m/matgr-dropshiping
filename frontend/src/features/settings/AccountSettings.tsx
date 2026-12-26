import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useStoreId } from "@/features/dashboard/DashboardLayout";
import { API_URL, type User } from "@/lib/api";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getAccountUser, updateAccount } from "./api";
import { PasswordForm } from "./PasswordForm";
import { sampleUser } from "./sample";

interface FormProps {
  user: User;
  languages: Language[];
  reload: () => void;
}

function ProfileForm({ user, languages, reload }: FormProps) {
  const { t } = useTranslation();
  // الحساب لا يتبع متجراً، ووجود الخادم يكفي للحفظ
  const { busy, run } = useAction(API_URL ? user.id : undefined, reload);
  const [name, setName] = useState(user.name);
  const [locale, setLocale] = useState(user.locale);
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (name.trim()) void run(() => updateAccount({ name: name.trim(), locale }));
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FormField required autoComplete="name" label={t("auth.fields.name")} value={name}
        onChange={(event) => setName(event.target.value)}
        error={submitted && !name.trim() ? t("auth.errors.required") : undefined} />
      <FormField readOnly dir="ltr" type="email" label={t("auth.fields.email")} value={user.email} />
      <FormField as="select" label={t("settings.accountLanguage")} value={locale}
        onChange={(event) => setLocale(event.target.value)}
        options={languages.map((l) => ({ value: l.code, label: l.name }))} />
      <Button type="submit" disabled={busy}>{t("common.save")}</Button>
    </form>
  );
}

export function AccountSettings({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  const storeId = useStoreId();
  const key = API_URL ? (storeId ?? "account") : undefined;
  const { data, failure, reload } = useResource(key, getAccountUser, sampleUser);

  return (
    <section aria-labelledby="account-settings" className="flex flex-col gap-4 rounded-lg border border-line p-4">
      <h2 id="account-settings" className="text-xl font-bold">{t("settings.account")}</h2>
      {failure ? <ErrorState onRetry={reload} /> : data ? <ProfileForm user={data} languages={languages} reload={reload} /> : <LoadingState />}
      <PasswordForm />
    </section>
  );
}

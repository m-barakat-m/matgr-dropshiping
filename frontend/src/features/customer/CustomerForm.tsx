import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { useAuthForm, type AuthMode, type Field } from "@/features/auth/useAuthForm";
import { API_URL } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { customerApi } from "./api";

const inputs = {
  name: { type: "text", autoComplete: "name" },
  email: { type: "email", autoComplete: "email", dir: "ltr" },
  password: { type: "password", autoComplete: "current-password", dir: "ltr" },
} as const;

/** دخول العميل أو إنشاء حسابه في متجر واحد */
export function CustomerForm({ subdomain, onSignedIn }: { subdomain: string; onSignedIn: () => void }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [mode, setMode] = useState<AuthMode>("login");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function send({ name, email, password }: Record<Field, string>) {
    if (!API_URL) return toast(t("common.notConnected"), "danger");
    const api = customerApi(subdomain);
    setBusy(true);
    setFailure(undefined);
    try {
      if (mode === "login") {
        await api.login(email, password);
        onSignedIn();
      } else {
        await api.register(name, email, password, i18n.language);
        toast(t("customer.registered"), "success");
        setMode("login");
      }
    } catch (error) {
      setFailure(errorKey(error));
    } finally {
      setBusy(false);
    }
  }

  const form = useAuthForm(mode, send);
  const fields: Field[] = mode === "signup" ? ["name", "email", "password"] : ["email", "password"];

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h2 className="text-xl font-bold">{t(`auth.${mode}.title`)}</h2>
      {failure && <p role="alert" className="text-danger">{t(failure)}</p>}
      <form noValidate onSubmit={form.submit} className="flex flex-col gap-3">
        {fields.map((field) => {
          const error = form.errors[field];
          return (
            <FormField key={field} label={t(`auth.fields.${field}`)} {...inputs[field]}
              autoComplete={field === "password" && mode === "signup" ? "new-password" : inputs[field].autoComplete}
              value={form.values[field]} onChange={(event) => form.set(field, event.target.value)}
              error={error && t(`auth.errors.${error}`)} />
          );
        })}
        <Button type="submit" disabled={busy}>{t(`auth.${mode}.submit`)}</Button>
      </form>
      {mode === "login" && (
        <Link href={`/store/${encodeURIComponent(subdomain)}/forgot-password`} className="underline">
          {t("customer.forgotPassword")}
        </Link>
      )}
      <Button variant="secondary" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setFailure(undefined); }}>
        {t(mode === "login" ? "customer.create" : "customer.have")}
      </Button>
    </div>
  );
}

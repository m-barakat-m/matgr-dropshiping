"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { API_URL } from "@/lib/api";
import { googleUrl, login, register } from "./api";
import { AuthCard } from "./AuthCard";
import { errorKey } from "./errors";
import { useAuthForm, type AuthMode, type Field } from "./useAuthForm";

const inputs: Record<Field, { type: string; autoComplete: string }> = {
  name: { type: "text", autoComplete: "name" },
  email: { type: "email", autoComplete: "email" },
  password: { type: "password", autoComplete: "current-password" },
};

interface Props {
  mode: AuthMode;
  oauthError?: string;
  referralCode?: string;
}

export function AuthScreen({ mode, oauthError, referralCode }: Props) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(oauthError ? errorKey(oauthError) : null);
  const [registered, setRegistered] = useState(false);

  async function send({ name, email, password }: Record<Field, string>) {
    // دون عنوان خادم تبقى الشاشة معاينة
    if (!API_URL) return toast(t("auth.notConnected"), "danger");
    setBusy(true);
    setFailure(null);
    try {
      if (mode === "login") {
        await login(email, password);
        router.push("/dashboard");
      } else {
        await register(name, email, password, i18n.language, referralCode);
        setRegistered(true);
      }
    } catch (error) {
      setFailure(errorKey(error));
    } finally {
      setBusy(false);
    }
  }

  const form = useAuthForm(mode, send);
  const fields: Field[] = mode === "signup" ? ["name", "email", "password"] : ["email", "password"];
  const other = mode === "login" ? "signup" : "login";

  if (registered) {
    return (
      <AuthCard title={t("auth.checkEmail.title")}>
        <p role="status">{t("auth.checkEmail.message", { email: form.values.email })}</p>
        <Link href="/login" className="underline">
          {t("auth.login.title")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t(`auth.${mode}.title`)}>
      {failure && (
        <p role="alert" className="text-danger">
          {t(failure)}
        </p>
      )}
      <form noValidate onSubmit={form.submit} className="flex flex-col gap-4">
        {fields.map((field) => {
          const error = form.errors[field];
          return (
            <FormField
              key={field}
              label={t(`auth.fields.${field}`)}
              {...inputs[field]}
              autoComplete={field === "password" && mode === "signup" ? "new-password" : inputs[field].autoComplete}
              value={form.values[field]}
              onChange={(event) => form.set(field, event.target.value)}
              error={error && t(`auth.errors.${error}`)}
            />
          );
        })}
        {mode === "login" && (
          <Link href="/forgot-password" className="-mt-2 self-end text-sm text-primary underline">
            {t("auth.forgot.link")}
          </Link>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {t(`auth.${mode}.submit`)}
        </Button>
      </form>
      <p className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t("auth.or")}
      </p>
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => (API_URL ? window.location.assign(googleUrl) : toast(t("auth.notConnected"), "danger"))}
      >
        {t("auth.google")}
      </Button>
      <Link href={`/${other}`} className="text-center text-primary underline">
        {t(`auth.${mode}.switch`)}
      </Link>
    </AuthCard>
  );
}

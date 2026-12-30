"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { API_URL } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { adminApi } from "./api";

export function AdminLogin() {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const apiMissing = !API_URL;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFailure(null);
    if (!email.trim() || !password) return;
    setBusy(true);
    try {
      await adminApi.login(email.trim(), password);
      router.replace("/admin");
    } catch (error) {
      setFailure(t(errorKey(error)));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 p-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{t("admin.login.title")}</h1>
        <p className="text-muted">{t("admin.login.subtitle")}</p>
      </header>
      {apiMissing && <p role="alert" className="rounded-lg border border-danger p-3 text-danger">{t("admin.apiMissing")}</p>}
      <form noValidate onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
        <FormField
          required
          type="email"
          dir="ltr"
          autoComplete="username"
          label={t("admin.email")}
          value={email}
          error={submitted && !email.trim() ? t("auth.errors.required") : undefined}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          required
          type="password"
          dir="ltr"
          autoComplete="current-password"
          label={t("auth.fields.password")}
          value={password}
          error={submitted && !password ? t("auth.errors.required") : undefined}
          onChange={(event) => setPassword(event.target.value)}
        />
        {failure && <p role="alert" className="text-danger">{failure}</p>}
        <Button type="submit" disabled={busy || apiMissing}>{busy ? t("common.loading") : t("admin.login.submit")}</Button>
      </form>
    </main>
  );
}

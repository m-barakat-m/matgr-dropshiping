"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { useAuthForm, type AuthMode, type Field } from "./useAuthForm";

const inputs: Record<Field, { type: string; autoComplete: string }> = {
  name: { type: "text", autoComplete: "name" },
  email: { type: "email", autoComplete: "email" },
  password: { type: "password", autoComplete: "current-password" },
};

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const { t } = useTranslation();
  const toast = useToast();
  // الربط الفعلي ينتظر عقود /auth في docs/02-api-contracts.md
  const form = useAuthForm(mode, () => toast(t("auth.notConnected"), "danger"));
  const fields: Field[] = mode === "signup" ? ["name", "email", "password"] : ["email", "password"];
  const other = mode === "login" ? "signup" : "login";

  return (
    <main className="mx-auto grid max-w-5xl items-center gap-8 p-4 lg:min-h-[80dvh] lg:grid-cols-2">
      <section className="hidden rounded-lg bg-primary p-8 text-on-primary lg:block">
        <p className="text-3xl font-bold">{t("app.name")}</p>
        <p className="mt-4 text-lg">{t("auth.pitch")}</p>
      </section>
      <section className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl font-bold">{t(`auth.${mode}.title`)}</h1>
        <form noValidate onSubmit={form.submit} className="flex flex-col gap-3">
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
          <Button type="submit">{t(`auth.${mode}.submit`)}</Button>
        </form>
        <Button variant="secondary" onClick={() => toast(t("auth.notConnected"), "danger")}>
          {t("auth.google")}
        </Button>
        <Link href={`/${other}`} className="text-center underline">
          {t(`auth.${mode}.switch`)}
        </Link>
      </section>
    </main>
  );
}

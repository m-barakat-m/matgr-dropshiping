"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SingleFieldScreen } from "@/features/auth/RecoveryScreens";
import { StorefrontShell } from "@/features/storefront/StorefrontShell";
import { isEmail, isPassword } from "@/features/auth/useAuthForm";
import { customerApi } from "./api";

const account = (subdomain: string) => `/store/${encodeURIComponent(subdomain)}/account`;

/** استعادة كلمة مرور العميل داخل متجر التاجر لا بهوية المنصة */
function storeFrame(subdomain: string) {
  return function frame(title: string, content: ReactNode) {
    return (
      <StorefrontShell subdomain={subdomain}>
        <section className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-lg border border-line bg-surface p-6">
          <h1 className="text-2xl font-bold">{title}</h1>
          {content}
        </section>
      </StorefrontShell>
    );
  };
}

export function CustomerForgotPassword({ subdomain }: { subdomain: string }) {
  const { t } = useTranslation();
  return (
    <SingleFieldScreen title={t("auth.forgot.title")} label={t("auth.fields.email")} type="email"
      invalid={t("auth.errors.email")} isValid={isEmail} submit={t("auth.forgot.submit")} success={t("auth.forgot.success")}
      onSubmit={customerApi(subdomain).forgotPassword} backHref={account(subdomain)} frame={storeFrame(subdomain)} />
  );
}

export function CustomerResetPassword({ subdomain, token }: { subdomain: string; token: string }) {
  const { t } = useTranslation();
  return (
    <SingleFieldScreen title={t("auth.reset.title")} label={t("auth.reset.newPassword")} type="password"
      invalid={t("auth.errors.password")} isValid={isPassword} submit={t("auth.reset.submit")} success={t("auth.reset.success")}
      onSubmit={(password) => customerApi(subdomain).resetPassword(token, password)} backHref={account(subdomain)} frame={storeFrame(subdomain)} />
  );
}

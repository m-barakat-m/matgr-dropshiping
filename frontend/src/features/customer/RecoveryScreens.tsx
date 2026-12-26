"use client";

import { useTranslation } from "react-i18next";
import { SingleFieldScreen } from "@/features/auth/RecoveryScreens";
import { isEmail, isPassword } from "@/features/auth/useAuthForm";
import { customerApi } from "./api";

const account = (subdomain: string) => `/store/${encodeURIComponent(subdomain)}/account`;

export function CustomerForgotPassword({ subdomain }: { subdomain: string }) {
  const { t } = useTranslation();
  return (
    <SingleFieldScreen title={t("auth.forgot.title")} label={t("auth.fields.email")} type="email"
      invalid={t("auth.errors.email")} isValid={isEmail} submit={t("auth.forgot.submit")} success={t("auth.forgot.success")}
      onSubmit={customerApi(subdomain).forgotPassword} backHref={account(subdomain)} />
  );
}

export function CustomerResetPassword({ subdomain, token }: { subdomain: string; token: string }) {
  const { t } = useTranslation();
  return (
    <SingleFieldScreen title={t("auth.reset.title")} label={t("auth.reset.newPassword")} type="password"
      invalid={t("auth.errors.password")} isValid={isPassword} submit={t("auth.reset.submit")} success={t("auth.reset.success")}
      onSubmit={(password) => customerApi(subdomain).resetPassword(token, password)} backHref={account(subdomain)} />
  );
}

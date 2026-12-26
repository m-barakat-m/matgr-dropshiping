"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AuthCard } from "@/features/auth/AuthCard";
import { errorKey } from "@/features/auth/errors";
import { API_URL, ApiError, hasAccessToken, refreshSession } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { useToast } from "@/widgets/Toast";
import { acceptInvitation } from "./api";

const signedOut = ["UNAUTHENTICATED", "TOKEN_EXPIRED", "REFRESH_REUSED", "CSRF_INVALID"];

export function AcceptInvitation({ token }: { token?: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | undefined>(token ? undefined : "errors.TOKEN_INVALID_OR_EXPIRED");
  const [needsLogin, setNeedsLogin] = useState(false);

  async function accept(value: string) {
    if (!API_URL) return toast(t("common.notConnected"), "danger");
    setBusy(true);
    setNeedsLogin(false);
    try {
      if (!hasAccessToken()) await refreshSession();
      await acceptInvitation(value);
      toast(t("invitation.accepted"), "success");
      router.push("/dashboard");
    } catch (error) {
      if (error instanceof ApiError && signedOut.includes(error.code)) setNeedsLogin(true);
      else setFailure(errorKey(error));
      setBusy(false);
    }
  }

  return (
    <AuthCard title={t("invitation.title")}>
      {failure ? (
        <p role="alert" className="text-danger">{t(failure)}</p>
      ) : (
        <>
          <p>{t("invitation.message")}</p>
          <Button disabled={busy} onClick={() => void accept(token!)}>{t("invitation.accept")}</Button>
        </>
      )}
      {needsLogin && (
        <p role="alert">
          {t("invitation.signIn")}{" "}
          <Link href="/login" target="_blank" className="underline">{t("invitation.login")}</Link>
        </p>
      )}
    </AuthCard>
  );
}

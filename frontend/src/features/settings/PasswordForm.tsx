import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { isPassword } from "@/features/auth/useAuthForm";
import { API_URL, ApiError } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { changePassword } from "./api";

export function PasswordForm() {
  const { t } = useTranslation();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [wrongCurrent, setWrongCurrent] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const currentError = wrongCurrent ? "settings.wrongPassword" : submitted && !current ? "auth.errors.required" : undefined;
  const nextError = submitted && !isPassword(next) ? "auth.errors.password" : undefined;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!current || !isPassword(next)) return;
    if (!API_URL) return toast(t("common.notConnected"), "danger");
    setBusy(true);
    try {
      await changePassword(current, next);
      toast(t("settings.passwordChanged"), "success");
      setCurrent("");
      setNext("");
      setSubmitted(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === "INVALID_CREDENTIALS") setWrongCurrent(true);
      else toast(t(errorKey(error)), "danger");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4 border-t border-line pt-4">
      <h3 className="font-bold">{t("settings.changePassword")}</h3>
      <FormField required type="password" autoComplete="current-password" label={t("settings.currentPassword")} value={current}
        onChange={(event) => { setCurrent(event.target.value); setWrongCurrent(false); }}
        error={currentError && t(currentError)} />
      <FormField required type="password" autoComplete="new-password" label={t("settings.newPassword")} value={next}
        onChange={(event) => setNext(event.target.value)}
        error={nextError && t(nextError)} />
      <Button type="submit" disabled={busy}>{t("settings.changePassword")}</Button>
    </form>
  );
}

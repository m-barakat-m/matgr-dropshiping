"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { forgotPassword, resetPassword, verifyEmail } from "./api";
import { AuthCard } from "./AuthCard";
import { errorKey } from "./errors";
import { isEmail, isPassword } from "./useAuthForm";

/** حالة طلب واحد: قيد الإرسال أو نجح أو كود خطأ */
function useAction() {
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; failure?: string }>({});
  async function run(action: () => Promise<void>) {
    setState({ busy: true });
    try {
      await action();
      setState({ done: true });
    } catch (error) {
      setState({ failure: errorKey(error) });
    }
  }
  return { ...state, run };
}

interface SingleFieldProps {
  title: string;
  label: string;
  type: "email" | "password";
  invalid: string;
  isValid: (value: string) => boolean;
  submit: string;
  success: string;
  onSubmit: (value: string) => Promise<void>;
  /** صفحة الدخول، والافتراضي دخول التاجر */
  backHref?: string;
  /** إطار بديل، مثل إطار المتجر. الافتراضي بطاقة المنصة */
  frame?: (title: string, content: ReactNode) => ReactNode;
}

const platformFrame = (title: string, content: ReactNode) => <AuthCard title={title}>{content}</AuthCard>;

export function SingleFieldScreen(props: SingleFieldProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const action = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (props.isValid(value)) void action.run(() => props.onSubmit(value));
  }

  return (props.frame ?? platformFrame)(props.title, (
    <>
      {action.done ? (
        <p role="status">{props.success}</p>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          {action.failure && (
            <p role="alert" className="text-danger">
              {t(action.failure)}
            </p>
          )}
          <FormField
            type={props.type}
            autoComplete={props.type === "email" ? "email" : "new-password"}
            label={props.label}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            error={touched && !props.isValid(value) ? props.invalid : undefined}
          />
          <Button type="submit" disabled={action.busy}>
            {props.submit}
          </Button>
        </form>
      )}
      <Link href={props.backHref ?? "/login"} className="underline">
        {t("auth.login.title")}
      </Link>
    </>
  ));
}

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  return (
    <SingleFieldScreen
      title={t("auth.forgot.title")}
      label={t("auth.fields.email")}
      type="email"
      invalid={t("auth.errors.email")}
      isValid={isEmail}
      submit={t("auth.forgot.submit")}
      success={t("auth.forgot.success")}
      onSubmit={forgotPassword}
    />
  );
}

export function ResetPasswordScreen({ token }: { token: string }) {
  const { t } = useTranslation();
  return (
    <SingleFieldScreen
      title={t("auth.reset.title")}
      label={t("auth.reset.newPassword")}
      type="password"
      invalid={t("auth.errors.password")}
      isValid={isPassword}
      submit={t("auth.reset.submit")}
      success={t("auth.reset.success")}
      onSubmit={(password) => resetPassword(token, password)}
    />
  );
}

export function VerifyEmailScreen({ token }: { token: string }) {
  const { t } = useTranslation();
  const action = useAction();
  return (
    <AuthCard title={t("auth.verify.title")}>
      {action.done ? (
        <p role="status">{t("auth.verify.success")}</p>
      ) : (
        <>
          {action.failure && (
            <p role="alert" className="text-danger">
              {t(action.failure)}
            </p>
          )}
          {/* بضغطة من المستخدم، حتى لا تستهلك فاحصات البريد الرمز */}
          <Button disabled={action.busy} onClick={() => void action.run(() => verifyEmail(token))}>
            {t("auth.verify.submit")}
          </Button>
        </>
      )}
      <Link href="/login" className="underline">
        {t("auth.login.title")}
      </Link>
    </AuthCard>
  );
}

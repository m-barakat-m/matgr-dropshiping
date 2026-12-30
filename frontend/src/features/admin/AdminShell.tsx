"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { Avatar } from "@/widgets/Avatar";
import { Drawer } from "@/widgets/Drawer";
import { Icon } from "@/widgets/Icon";
import { LanguageSelect } from "@/widgets/LanguageSelect";
import { Menu } from "@/widgets/Menu";
import { usePreferences } from "@/widgets/preferences-context";
import { CONTENT_ID, SkipLink } from "@/widgets/SkipLink";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { adminApi } from "./api";
import { isActivePath, visibleNavigation } from "./navigation";
import { AdminProvider, useAdmin, useAdminAuth } from "./session";

const entry = "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-start hover:bg-surface";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;
  return <AdminGuard>{children}</AdminGuard>;
}

function AdminGuard({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, retry } = useAdminAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (state.status === "signedOut") router.replace("/admin/login");
  }, [state.status, router]);

  if (state.status === "loading" || state.status === "signedOut") {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <LoadingState />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <ErrorState onRetry={retry} messageKey={state.messageKey} />
        <p className="mt-3 text-center text-sm text-muted">{t("admin.loginHint")}</p>
      </div>
    );
  }

  return (
    <AdminProvider admin={state.admin}>
      <AdminChrome open={open} onOpenChange={setOpen}>
        {children}
      </AdminChrome>
    </AdminProvider>
  );
}

function AdminChrome({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const admin = useAdmin();
  const router = useRouter();
  const toast = useToast();
  const { mode, toggleMode } = usePreferences();
  const title = t("admin.title");

  async function signOut() {
    try {
      await adminApi.logout();
      router.replace("/admin/login");
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg px-4 py-2 print:hidden">
        <button
          type="button"
          aria-label={t("nav.menu")}
          onClick={() => onOpenChange(true)}
          className="flex size-11 items-center justify-center rounded-md border border-line lg:hidden"
        >
          <Icon name="menu" />
        </button>
        <Link href="/admin" className="truncate text-lg font-bold">{title}</Link>
        <div className="ms-auto flex items-center gap-2">
          <span className="hidden max-w-40 truncate text-sm text-muted md:inline">
            {t(`admin.roles.${admin.user.role}`, { defaultValue: admin.user.role })}
          </span>
          <Menu
            label={t("account.menu", { name: admin.user.name })}
            trigger={
              <>
                <Avatar name={admin.user.name} />
                <span className="hidden max-w-32 truncate font-bold sm:block">{admin.user.name}</span>
                <Icon name="chevron" className="size-4" />
              </>
            }
          >
            <ul className="flex flex-col">
              <li className="truncate px-3 py-2 text-sm text-muted" dir="ltr">{admin.user.email}</li>
              <li>
                <button type="button" onClick={toggleMode} className={entry}>
                  <Icon name={mode === "dark" ? "sun" : "moon"} />
                  {t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
                </button>
              </li>
              <li className="px-3 py-2"><LanguageSelect className="w-full" /></li>
              <li className="border-t border-line pt-1">
                <button type="button" onClick={() => void signOut()} className={`${entry} text-danger`}>
                  <Icon name="logout" />
                  {t("auth.logout")}
                </button>
              </li>
            </ul>
          </Menu>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-e border-line bg-surface p-3 lg:block print:hidden">
          <AdminSidebar />
        </aside>
        <main id={CONTENT_ID} tabIndex={-1} className="min-w-0 flex-1 p-4">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
      <Drawer open={open} title={title} onClose={() => onOpenChange(false)}>
        <div
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) onOpenChange(false);
          }}
        >
          <AdminSidebar />
        </div>
      </Drawer>
    </div>
  );
}

function AdminSidebar() {
  const { t } = useTranslation();
  const admin = useAdmin();
  const pathname = usePathname();
  const groups = visibleNavigation(admin.permissions);

  return (
    <nav aria-label={t("nav.label")} className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.key}>
          <p className="mb-1 px-3 text-xs font-bold text-muted">{t(`admin.groups.${group.key}`)}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-md px-3 ${
                      active ? "bg-primary font-bold text-on-primary" : "hover:bg-bg"
                    }`}
                  >
                    <Icon name={item.icon} />
                    {t(`admin.nav.${item.key}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

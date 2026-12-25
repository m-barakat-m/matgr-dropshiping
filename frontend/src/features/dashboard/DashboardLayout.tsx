"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { logout } from "@/features/auth/api";
import { errorKey } from "@/features/auth/errors";
import { can } from "@/features/session/permissions";
import { useSession } from "@/features/session/useSession";
import { Avatar } from "@/widgets/Avatar";
import { Button } from "@/widgets/Button";
import { Drawer } from "@/widgets/Drawer";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";

const sections = ["overview", "products", "orders", "team", "roles", "themes", "wallet", "settings"] as const;

const required: Partial<Record<(typeof sections)[number], string>> = {
  products: "products:read",
  orders: "orders:read",
  team: "staff:read",
  roles: "staff:read",
  themes: "themes:read",
  wallet: "wallet:read",
  settings: "settings:read",
};

const routes: Partial<Record<(typeof sections)[number], string>> = {
  overview: "/dashboard",
  products: "/dashboard/products",
  orders: "/dashboard/orders",
  team: "/dashboard/team",
  roles: "/dashboard/roles",
  wallet: "/dashboard/wallet",
};

/** صلاحيات العضو الحالي، و undefined في وضع المعاينة */
const PermissionsContext = createContext<string[] | undefined>(undefined);
export const usePermissions = () => useContext(PermissionsContext);

/** متجر العضو الحالي، و undefined في وضع المعاينة */
const StoreContext = createContext<string | undefined>(undefined);
export const useStoreId = () => useContext(StoreContext);

function Nav({ permissions }: { permissions?: string[] }) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <nav aria-label={t("nav.label")}>
      <ul className="flex flex-col gap-1">
        {sections.filter((section) => can(permissions, required[section] ?? "")
          || !required[section]).map((section) => {
          const href = routes[section];
          const active = href === "/dashboard" ? pathname === href : Boolean(href && pathname.startsWith(href));
          return (
            <li key={section}>
              {href ? (
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-md px-3 py-2 ${active ? "bg-primary text-on-primary" : ""}`}
                >
                  {t(`nav.${section}`)}
                </Link>
              ) : (
                <span aria-disabled="true" className="block px-3 py-2 text-muted">
                  {t(`nav.${section}`)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface Props {
  storeName: string;
  /** الصلاحية اللازمة لعرض الصفحة، والتحقق الفعلي في الخادم */
  requires?: string;
  children: ReactNode;
}

export function DashboardLayout({ storeName, requires, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const { state, retry } = useSession();

  if (state.status === "loading") return <LoadingState />;
  if (state.status === "error") return <ErrorState onRetry={retry} />;

  // تبديل المتاجر يأتي مع المرحلة 2
  const membership = state.status === "ready" ? state.me.stores[0] : undefined;
  const permissions = state.status === "ready" ? (membership?.permissions ?? []) : undefined;
  const name = membership?.name ?? (state.status === "ready" ? state.me.user.name : storeName);
  const roles = membership?.roles.map((role) => t(`roles.${role}`, { defaultValue: role })).join("، ");

  async function signOut() {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    }
  }

  return (
    <div className="flex">
      <aside className="hidden min-h-dvh w-60 shrink-0 border-e border-line bg-surface p-4 lg:block">
        <p className="mb-4 text-xl font-bold">{t("app.name")}</p>
        <Nav permissions={permissions} />
      </aside>
      <main className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 p-4">
          <span className="lg:hidden">
            <Button variant="secondary" onClick={() => setOpen(true)}>
              {t("nav.menu")}
            </Button>
          </span>
          <Link href="/dashboard/stores/new" className="underline">
            {t("stores.create")}
          </Link>
          <span className="flex items-center gap-2">
            <Avatar name={name} />
            <span className="font-bold">{name}</span>
            {roles && <span className="text-sm text-muted">{roles}</span>}
          </span>
          {state.status === "ready" && (
            <Button variant="secondary" onClick={() => void signOut()}>
              {t("auth.logout")}
            </Button>
          )}
        </div>
        <StoreContext.Provider value={membership?.id}>
        <PermissionsContext.Provider value={permissions}>
          {!requires || can(permissions, requires) ? children : <p role="alert" className="p-4">{t("errors.FORBIDDEN")}</p>}
        </PermissionsContext.Provider>
        </StoreContext.Provider>
      </main>
      <Drawer open={open} title={t("app.name")} onClose={() => setOpen(false)}>
        <Nav permissions={permissions} />
      </Drawer>
    </div>
  );
}

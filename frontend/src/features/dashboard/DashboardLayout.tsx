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

const sections = ["overview", "stats", "products", "categories", "orders", "coupons", "shipping", "team", "roles", "themes", "wallet", "gateways", "plans", "referral", "settings"] as const;

const required: Partial<Record<(typeof sections)[number], string>> = {
  stats: "stats:read",
  products: "products:read",
  categories: "categories:read",
  orders: "orders:read",
  coupons: "coupons:manage",
  shipping: "shipping:manage",
  team: "staff:read",
  roles: "staff:read",
  themes: "themes:read",
  wallet: "wallet:read",
  gateways: "gateways:read",
  plans: "wallet:read",
};

const routes: Partial<Record<(typeof sections)[number], string>> = {
  overview: "/dashboard",
  products: "/dashboard/products",
  categories: "/dashboard/categories",
  orders: "/dashboard/orders",
  coupons: "/dashboard/coupons",
  themes: "/dashboard/themes",
  team: "/dashboard/team",
  roles: "/dashboard/roles",
  wallet: "/dashboard/wallet",
  stats: "/dashboard/stats",
  gateways: "/dashboard/gateways",
  shipping: "/dashboard/shipping",
  plans: "/dashboard/plans",
  referral: "/dashboard/referral",
  settings: "/dashboard/settings",
};

/** صلاحيات العضو الحالي، و undefined في وضع المعاينة */
const PermissionsContext = createContext<string[] | undefined>(undefined);
export const usePermissions = () => useContext(PermissionsContext);

/** متجر العضو الحالي، و undefined في وضع المعاينة */
const StoreContext = createContext<string | undefined>(undefined);
export const useStoreId = () => useContext(StoreContext);

/** اسم المتجر المعروض */
const NameContext = createContext("");
export const useStoreName = () => useContext(NameContext);

/** ملكية الحساب، وصحيحة في وضع المعاينة */
const OwnerContext = createContext(true);
export const useIsOwner = () => useContext(OwnerContext);

function Nav({ permissions, owner }: { permissions?: string[]; owner: boolean }) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <nav aria-label={t("nav.label")}>
      <ul className="flex flex-col gap-1">
        {sections.filter((section) => {
          // الإحالة تخص حساب المالك
          if (section === "referral") return owner;
          const permission = required[section];
          return !permission || can(permissions, permission);
        }).map((section) => {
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
  ownerOnly?: boolean;
  children: ReactNode;
}

export function DashboardLayout({ storeName, requires, ownerOnly, children }: Props) {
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
  const owner = state.status !== "ready" || (membership?.roles.includes("owner") ?? false);
  const allowed = (!requires || can(permissions, requires)) && (!ownerOnly || owner);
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
      <aside className="hidden min-h-dvh w-60 shrink-0 border-e border-line bg-surface p-4 lg:block print:hidden">
        <p className="mb-4 text-xl font-bold">{t("app.name")}</p>
        <Nav permissions={permissions} owner={owner} />
      </aside>
      <main className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 print:hidden">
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
        <NameContext.Provider value={name}>
        <StoreContext.Provider value={membership?.id}>
        <PermissionsContext.Provider value={permissions}>
          <OwnerContext.Provider value={owner}>
          {allowed ? children : <p role="alert" className="p-4">{t("errors.FORBIDDEN")}</p>}
          </OwnerContext.Provider>
        </PermissionsContext.Provider>
        </StoreContext.Provider>
        </NameContext.Provider>
      </main>
      <Drawer open={open} title={t("app.name")} onClose={() => setOpen(false)}>
        <Nav permissions={permissions} owner={owner} />
      </Drawer>
    </div>
  );
}

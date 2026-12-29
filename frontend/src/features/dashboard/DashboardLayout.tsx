"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { logout } from "@/features/auth/api";
import { errorKey } from "@/features/auth/errors";
import { can } from "@/features/session/permissions";
import { useSession } from "@/features/session/useSession";
import { Drawer } from "@/widgets/Drawer";
import { CONTENT_ID, SkipLink } from "@/widgets/SkipLink";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { Sidebar, type Viewer } from "./Sidebar";
import { TopBar } from "./TopBar";

/** صلاحيات العضو الحالي، و undefined في وضع المعاينة */
const PermissionsContext = createContext<string[] | undefined>(undefined);
export const usePermissions = () => useContext(PermissionsContext);

/** متجر العضو الحالي، و undefined في وضع المعاينة */
const StoreContext = createContext<string | undefined>(undefined);
export const useStoreId = () => useContext(StoreContext);

/** عنوان المتجر في الرابط، ومتجر demo في وضع المعاينة */
const SubdomainContext = createContext("demo");
export const useStoreSubdomain = () => useContext(SubdomainContext);

/** اسم المتجر المعروض */
const NameContext = createContext("");
export const useStoreName = () => useContext(NameContext);

/** ملكية الحساب، وصحيحة في وضع المعاينة */
const OwnerContext = createContext(true);
export const useIsOwner = () => useContext(OwnerContext);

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
  if (state.status === "error") return <ErrorState onRetry={retry} messageKey={state.messageKey} />;

  // تبديل المتاجر يأتي مع المرحلة 2
  const membership = state.status === "ready" ? state.me.stores[0] : undefined;
  const permissions = state.status === "ready" ? (membership?.permissions ?? []) : undefined;
  const owner = state.status !== "ready" || (membership?.roles.includes("owner") ?? false);
  const allowed = (!requires || can(permissions, requires)) && (!ownerOnly || owner);
  const name = membership?.name ?? (state.status === "ready" ? state.me.user.name : storeName);
  const viewer: Viewer = {
    userName: state.status === "ready" ? state.me.user.name : t("account.previewUser"),
    storeName: name,
    roles: membership?.roles.map((role) => t(`roles.${role}`, { defaultValue: role })).join("، "),
    permissions,
    owner,
  };

  async function signOut() {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <TopBar viewer={viewer} onOpenSidebar={() => setOpen(true)}
        onSignOut={state.status === "ready" ? () => void signOut() : undefined} />
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-e border-line bg-surface p-3 lg:block print:hidden">
          <Sidebar viewer={viewer} />
        </aside>
        <main id={CONTENT_ID} tabIndex={-1} className="min-w-0 flex-1 pt-4">
          <div className="mx-auto max-w-6xl">
            <NameContext.Provider value={name}>
              <SubdomainContext.Provider value={membership?.subdomain ?? "demo"}>
                <StoreContext.Provider value={membership?.id}>
                <PermissionsContext.Provider value={permissions}>
                  <OwnerContext.Provider value={owner}>
                    {allowed ? children : <p role="alert" className="p-4">{t("errors.FORBIDDEN")}</p>}
                  </OwnerContext.Provider>
                </PermissionsContext.Provider>
              </StoreContext.Provider>
                </SubdomainContext.Provider>
            </NameContext.Provider>
          </div>
        </main>
      </div>
      <Drawer open={open} title={t("app.name")} onClose={() => setOpen(false)}>
        {/* يُغلق الدرج عند اختيار رابط */}
        <div onClick={(event) => { if ((event.target as HTMLElement).closest("a")) setOpen(false); }}>
          <Sidebar viewer={viewer} />
        </div>
      </Drawer>
    </div>
  );
}

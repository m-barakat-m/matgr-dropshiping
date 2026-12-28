"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/widgets/Avatar";
import { Icon } from "@/widgets/Icon";
import { LanguageSelect } from "@/widgets/LanguageSelect";
import { Menu } from "@/widgets/Menu";
import { usePreferences } from "@/widgets/preferences-context";
import { accountItems } from "./navigation";
import { isActive, visible, type Viewer } from "./Sidebar";

const entry = "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-start hover:bg-surface";

interface Props {
  viewer: Viewer;
  onOpenSidebar: () => void;
  /** غير متاح في وضع المعاينة */
  onSignOut?: () => void;
}

export function TopBar({ viewer, onOpenSidebar, onSignOut }: Props) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { mode, toggleMode } = usePreferences();
  const items = accountItems.filter(visible(viewer));

  return (
    <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg px-4 py-2 print:hidden">
      <button type="button" aria-label={t("nav.menu")} onClick={onOpenSidebar}
        className="flex size-11 items-center justify-center rounded-md border border-line lg:hidden">
        <Icon name="menu" />
      </button>
      <Link href="/dashboard" className="truncate text-lg font-bold">{t("app.name")}</Link>
      <nav aria-label={t("account.navigation")} className="ms-auto hidden md:block">
        <ul className="flex gap-1">
          {items.map((item) => (
            <li key={item.key}>
              <Link href={item.href} aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-md px-3 hover:bg-surface ${isActive(pathname, item.href) ? "bg-surface font-bold text-primary" : ""}`}>
                <Icon name={item.icon} />
                {t(`nav.${item.key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ms-auto md:ms-2">
        <Menu label={t("account.menu", { name: viewer.userName })}
          trigger={<>
            <Avatar name={viewer.userName} />
            <span className="hidden max-w-32 truncate font-bold sm:block">{viewer.userName}</span>
            <Icon name="chevron" className="size-4" />
          </>}>
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.key} className="md:hidden">
                <Link href={item.href} className={entry}><Icon name={item.icon} />{t(`nav.${item.key}`)}</Link>
              </li>
            ))}
            <li><Link href="/dashboard/account" className={entry}><Icon name="user" />{t("nav.account")}</Link></li>
            <li><Link href="/dashboard/stores/new" className={entry}><Icon name="plus" />{t("stores.create")}</Link></li>
            <li>
              <button type="button" onClick={toggleMode} className={entry}>
                <Icon name={mode === "dark" ? "sun" : "moon"} />
                {t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
              </button>
            </li>
            <li className="px-3 py-2"><LanguageSelect className="w-full" /></li>
            {onSignOut && (
              <li className="border-t border-line pt-1">
                <button type="button" onClick={onSignOut} className={`${entry} text-danger`}>
                  <Icon name="logout" />{t("auth.logout")}
                </button>
              </li>
            )}
          </ul>
        </Menu>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { can } from "@/features/session/permissions";
import { Avatar } from "@/widgets/Avatar";
import { Icon } from "@/widgets/Icon";
import { storeGroups, type NavItem } from "./navigation";

export interface Viewer {
  userName: string;
  storeName: string;
  roles?: string;
  permissions?: string[];
  owner: boolean;
}

export const visible = (viewer: Viewer) => (item: NavItem) =>
  item.ownerOnly ? viewer.owner : !item.permission || can(viewer.permissions, item.permission);

export const isActive = (pathname: string, href: string) =>
  href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

export function Sidebar({ viewer }: { viewer: Viewer }) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-lg border border-line bg-bg p-3">
        <Avatar name={viewer.userName} />
        <p className="min-w-0">
          <span className="block truncate font-bold">{viewer.userName}</span>
          <span className="block truncate text-sm text-muted">{viewer.storeName}</span>
          {viewer.roles && <span className="block truncate text-xs text-muted">{viewer.roles}</span>}
        </p>
      </div>
      <nav aria-label={t("nav.label")} className="flex flex-col gap-4">
        {storeGroups.map((group) => {
          const items = group.items.filter(visible(viewer));
          if (!items.length) return null;
          return (
            <div key={group.key}>
              <p className="mb-1 px-3 text-xs font-bold text-muted">{t(`nav.groups.${group.key}`)}</p>
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.key}>
                      <Link href={item.href} aria-current={active ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-md px-3 ${active ? "bg-primary font-bold text-on-primary" : "hover:bg-bg"}`}>
                        <Icon name={item.icon} />
                        {t(`nav.${item.key}`)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

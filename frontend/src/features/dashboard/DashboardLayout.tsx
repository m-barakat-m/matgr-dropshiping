"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/widgets/Avatar";
import { Button } from "@/widgets/Button";
import { Drawer } from "@/widgets/Drawer";

const sections = ["overview", "products", "orders", "team", "themes", "wallet", "settings"] as const;

const routes: Partial<Record<(typeof sections)[number], string>> = {
  overview: "/dashboard",
  products: "/dashboard/products",
};

function Nav() {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <nav aria-label={t("nav.label")}>
      <ul className="flex flex-col gap-1">
        {sections.map((section) => {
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

export function DashboardLayout({ storeName, children }: { storeName: string; children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex">
      <aside className="hidden min-h-dvh w-60 shrink-0 border-e border-line bg-surface p-4 lg:block">
        <p className="mb-4 text-xl font-bold">{t("app.name")}</p>
        <Nav />
      </aside>
      <main className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 p-4">
          <span className="lg:hidden">
            <Button variant="secondary" onClick={() => setOpen(true)}>
              {t("nav.menu")}
            </Button>
          </span>
          <span className="flex items-center gap-2">
            <Avatar name={storeName} />
            <span className="font-bold">{storeName}</span>
          </span>
        </div>
        {children}
      </main>
      <Drawer open={open} title={t("app.name")} onClose={() => setOpen(false)}>
        <Nav />
      </Drawer>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Drawer } from "@/widgets/Drawer";
import { itemCount } from "./cart";
import { Icon } from "./icons";
import type { StoreProfile } from "./profile";
import { storePath } from "./StorefrontShell";
import { useCart } from "./useCart";

/** classic: الشعار ثم الروابط في صف واحد. centered: الشعار في المنتصف والروابط تحته */
export type HeaderLayout = "classic" | "centered";

interface Props {
  subdomain: string;
  profile: StoreProfile;
  layout: HeaderLayout;
}

export function Brand({ profile, subdomain, large }: { profile: StoreProfile; subdomain: string; large?: boolean }) {
  const name = profile.name ?? subdomain;
  return (
    <Link href={storePath(subdomain)} className={`flex min-h-11 items-center gap-2 font-bold ${large ? "text-2xl" : "text-xl"}`}>
      {profile.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- الشعار يرفعه التاجر وأبعاده غير معروفة
        <img src={profile.logo} alt={name} className={`w-auto max-w-40 object-contain ${large ? "h-12" : "h-9"}`} />
      ) : name}
    </Link>
  );
}

export function StoreHeader({ subdomain, profile, layout }: Props) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { lines } = useCart(subdomain);
  const base = storePath(subdomain);
  const count = itemCount(lines);
  const links = [{ href: base, label: t("storefront.products") }, { href: `${base}/track`, label: t("tracking.title") }];
  const icon = "relative flex min-h-11 min-w-11 items-center justify-center rounded-full";

  const nav = (className: string, onNavigate?: () => void) => (
    <ul className={className}>
      {links.map((link) => (
        <li key={link.href}>
          <Link href={link.href} onClick={onNavigate} aria-current={pathname === link.href ? "page" : undefined}
            className={`flex min-h-11 items-center border-b-2 px-1 ${pathname === link.href ? "border-primary font-bold" : "border-transparent"}`}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
  const menu = (
    <button type="button" className={`${icon} md:hidden`} aria-label={t("storefront.openMenu")} onClick={() => setOpen(true)}>
      <Icon name="menu" />
    </button>
  );
  const actions = (
    <div className="flex items-center gap-1">
      <Link href={`${base}/account`} className={icon} aria-label={t("customer.title")}><Icon name="user" /></Link>
      <Link href={`${base}/cart`} className={icon} aria-label={t("storefront.cartCount", { count })}>
        <Icon name="cart" />
        {count > 0 && (
          <span aria-hidden="true" className="absolute top-0 end-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs font-bold text-on-primary">{count}</span>
        )}
      </Link>
    </div>
  );

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg">
      {profile.announcement && <p className="bg-primary px-4 py-2 text-center text-sm text-on-primary">{profile.announcement}</p>}
      <nav aria-label={t("storefront.menu")} className="mx-auto max-w-6xl px-4">
        {layout === "centered" ? (
          <>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2">
              <div>{menu}</div>
              <Brand profile={profile} subdomain={subdomain} large />
              <div className="justify-self-end">{actions}</div>
            </div>
            {nav("hidden justify-center gap-8 border-t border-line md:flex")}
          </>
        ) : (
          <div className="flex items-center gap-3 py-2">
            {menu}
            <Brand profile={profile} subdomain={subdomain} />
            {nav("ms-8 hidden gap-6 md:flex")}
            <div className="ms-auto">{actions}</div>
          </div>
        )}
      </nav>
      <Drawer open={open} title={profile.name ?? subdomain} onClose={() => setOpen(false)}>
        {nav("flex flex-col gap-1", () => setOpen(false))}
      </Drawer>
    </header>
  );
}

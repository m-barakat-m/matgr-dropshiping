"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { isLink, type ThemeConfig } from "@/features/theme-config/model";
import { usePublicName } from "@/features/theme-config/storage";
import { localized } from "./model";

export function StoreFooter({ subdomain, config, href }: { subdomain: string; config: ThemeConfig; href: (path?: string) => string }) {
  const { t, i18n } = useTranslation();
  const { footer } = config;
  const name = usePublicName(subdomain);
  const about = localized(footer.about, i18n.language);
  const address = localized(footer.address, i18n.language);
  const socials = (["facebook", "instagram", "tiktok"] as const).filter((key) => isLink(footer[key]));
  const whatsapp = footer.whatsapp.replace(/\D/g, "");
  const link = "flex min-h-11 items-center underline";

  return (
    <footer data-store="footer" className="mt-auto">
      <div className="mx-auto grid max-w-6xl gap-6 p-6 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <p className="text-lg font-bold">{name}</p>
          {about && <p data-store="description">{about}</p>}
        </div>
        <nav aria-label={t("storefront.links")}>
          <Link href={href()} className={link}>{t("storefront.products")}</Link>
          <Link href={href("/track")} className={link}>{t("tracking.title")}</Link>
          <Link href={href("/account")} className={link}>{t("customer.title")}</Link>
        </nav>
        <div className="flex flex-col">
          {footer.phone && <a href={`tel:${footer.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className={`${link} self-start`}>{footer.phone}</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp}`} rel="noreferrer" target="_blank" className={link}>{t("storefront.whatsapp")}</a>}
          {footer.email && <a href={`mailto:${footer.email}`} className={link}>{footer.email}</a>}
          {address && <p>{address}</p>}
          {socials.map((key) => (
            <a key={key} href={footer[key]} rel="noreferrer" target="_blank" className={link}>{t(`storefront.social.${key}`)}</a>
          ))}
        </div>
      </div>
    </footer>
  );
}

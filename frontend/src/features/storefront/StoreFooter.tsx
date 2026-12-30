"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { isLink, type ThemeConfig } from "@/features/theme-config/model";
import { usePublicName } from "@/features/theme-config/storage";
import { localized } from "./model";

const DEFAULT_LOGO = "/stores_logo/logo_test.png";
const SHOWCASE_SUBDOMAINS = new Set([
  "classic-hub", "warm-craft", "atelier-style", "volt-gear", "bloom-care", "nexus-tech", "lumina-home",
]);

const BUILTIN_ICONS: Record<"facebook" | "instagram" | "tiktok" | "youtube", string> = {
  facebook: "/social/facebook.webp",
  instagram: "/social/insta.webp",
  tiktok: "/social/tiktok.webp",
  youtube: "/social/youtube.webp",
};

export function StoreFooter({ subdomain, config, href }: { subdomain: string; config: ThemeConfig; href: (path?: string) => string }) {
  const { t, i18n } = useTranslation();
  const { footer } = config;
  const name = usePublicName(subdomain);
  const logoSrc = config.logo || DEFAULT_LOGO;
  const about = localized(footer.about, i18n.language);
  const address = localized(footer.address, i18n.language);
  const builtinSocials = (["facebook", "instagram", "tiktok", "youtube"] as const)
    .map((key) => ({ key, url: footer[key] ?? "" }))
    .filter((item) => isLink(item.url));
  const customSocials = (footer.socials ?? []).filter((item) => item.enabled && isLink(item.url));
  const hasRealSocials = builtinSocials.length > 0 || customSocials.length > 0;
  const previewSocials = !hasRealSocials && SHOWCASE_SUBDOMAINS.has(subdomain)
    ? (["facebook", "instagram", "tiktok", "youtube"] as const).map((key) => ({ key, url: "#footer-socials" }))
    : [];
  const whatsapp = footer.whatsapp.replace(/\D/g, "");
  const link = "flex min-h-9 items-center text-sm no-underline transition hover:opacity-75";

  const showCopyright = footer.showCopyright !== false;
  const customCopyright = footer.copyright ? localized(footer.copyright, i18n.language).trim() : "";
  const copyrightText = customCopyright || `© ${new Date().getFullYear()} ${name}`;

  return (
    <footer data-store="footer" className="mt-auto">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-8 sm:grid-cols-3">
        <div className="flex flex-col gap-3">
          <Link href={href()} className="flex items-center gap-2.5 text-base font-bold no-underline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} alt={name} className="h-9 w-9 rounded-md bg-white/95 p-0.5 object-contain" />
            <span>{name}</span>
          </Link>
          {about && <p data-store="description" className="text-sm leading-relaxed opacity-85">{about}</p>}
        </div>
        <nav aria-label={t("storefront.links")} className="flex flex-col gap-0.5">
          <Link href={href()} className={link}>{t("storefront.products")}</Link>
          <Link href={href("/track")} className={link}>{t("tracking.title")}</Link>
          <Link href={href("/account")} className={link}>{t("customer.title")}</Link>
        </nav>
        <div className="flex flex-col gap-0.5">
          {footer.phone && <a href={`tel:${footer.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className={`${link} self-start`}>{footer.phone}</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp}`} rel="noreferrer" target="_blank" className={link}>{t("storefront.whatsapp")}</a>}
          {footer.email && <a href={`mailto:${footer.email}`} className={link}>{footer.email}</a>}
          {address && <p className="py-1 text-sm opacity-85">{address}</p>}
          {(hasRealSocials || previewSocials.length > 0) && (
            <div id="footer-socials" className="mt-3 flex flex-wrap items-center gap-2">
              {builtinSocials.map(({ key, url }) => (
                <a
                  key={key}
                  href={url}
                  rel="noreferrer"
                  target="_blank"
                  aria-label={key}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-current/20 bg-white/95 p-1.5 no-underline transition hover:scale-105"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={BUILTIN_ICONS[key]} alt={key} className="size-5 object-contain" />
                </a>
              ))}
              {previewSocials.map(({ key, url }) => (
                <a
                  key={key}
                  href={url}
                  aria-label={key}
                  title={key}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-current/20 bg-white/95 p-1.5 no-underline transition hover:scale-105"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={BUILTIN_ICONS[key]} alt={key} className="size-5 object-contain" />
                </a>
              ))}
              {customSocials.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  rel="noreferrer"
                  target="_blank"
                  aria-label={item.label || item.id}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-current/20 bg-white/10 px-3 py-1 text-xs font-semibold no-underline transition hover:bg-white/20"
                >
                  {isLink(item.icon) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.icon} alt="" className="size-4 object-contain" />
                  )}
                  {item.label || item.id}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      {showCopyright && (
        <div className="border-t border-current/15">
          <div className="mx-auto flex max-w-6xl items-center justify-center px-6 py-3 text-center text-xs opacity-80">
            <p>{copyrightText}</p>
          </div>
        </div>
      )}
    </footer>
  );
}

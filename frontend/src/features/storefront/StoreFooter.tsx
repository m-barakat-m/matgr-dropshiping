"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { socialKeys, whatsappLink, type StoreProfile } from "./profile";
import { storePath } from "./StorefrontShell";
import { Brand } from "./StoreHeader";

export function StoreFooter({ subdomain, profile }: { subdomain: string; profile: StoreProfile }) {
  const { t } = useTranslation();
  const base = storePath(subdomain);
  const link = "inline-flex min-h-11 items-center underline";
  const social = socialKeys.filter((key) => profile[key]);
  const contact = profile.phone || profile.whatsapp || profile.email || profile.address;

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 p-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col items-start gap-2">
          <Brand profile={profile} subdomain={subdomain} />
          {profile.about && <p className="text-muted">{profile.about}</p>}
        </div>
        <div>
          <h2 className="mb-2 font-bold">{t("storefront.links")}</h2>
          <ul>
            <li><Link href={base} className={link}>{t("storefront.products")}</Link></li>
            <li><Link href={`${base}/track`} className={link}>{t("tracking.title")}</Link></li>
            <li><Link href={`${base}/account`} className={link}>{t("customer.title")}</Link></li>
          </ul>
        </div>
        {(contact || social.length > 0) && (
          <div>
            <h2 className="mb-2 font-bold">{t("storefront.contact")}</h2>
            <ul>
              {profile.phone && <li><a href={`tel:${profile.phone}`} className={link} dir="ltr">{profile.phone}</a></li>}
              {profile.whatsapp && <li><a href={whatsappLink(profile.whatsapp)} rel="noopener noreferrer" target="_blank" className={link}>{t("storefront.whatsapp")}</a></li>}
              {profile.email && <li><a href={`mailto:${profile.email}`} className={link} dir="ltr">{profile.email}</a></li>}
              {profile.address && <li className="py-2 text-muted">{profile.address}</li>}
              {social.map((key) => (
                <li key={key}><a href={profile[key]} rel="noopener noreferrer" target="_blank" className={link}>{t(`storefront.social.${key}`)}</a></li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="border-t border-line p-4 text-center text-sm text-muted">
        {t("storefront.rights", { year: new Date().getFullYear(), name: profile.name ?? subdomain })}
      </p>
    </footer>
  );
}

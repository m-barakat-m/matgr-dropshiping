import { cookies } from "next/headers";
import { createInstance } from "i18next";
import { loadLocales } from "./locales.server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale } from "./types";

export async function getActiveLocale(locales: Locale[] = loadLocales()): Promise<Locale> {
  const wanted = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale =
    locales.find((item) => item.code === wanted) ??
    locales.find((item) => item.code === DEFAULT_LOCALE);
  if (!locale) throw new Error(`Missing default locale: ${DEFAULT_LOCALE}`);
  return locale;
}

/** عنوان الصفحة بلغة المستخدم: "الشاشة | التطبيق" */
export async function pageMetadata(titleKey: string) {
  const { code, translation } = await getActiveLocale();
  const i18n = createInstance();
  await i18n.init({ lng: code, resources: { [code]: { translation } } });
  return { title: `${i18n.t(titleKey)} | ${i18n.t("app.name")}` };
}

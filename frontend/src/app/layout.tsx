import "@fontsource/noto-kufi-arabic/400.css";
import "@fontsource/noto-kufi-arabic/700.css";
import "./globals.css";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { loadLocales } from "@/i18n/locales.server";
import { DEFAULT_LOCALE, LOCALE_COOKIE } from "@/i18n/types";
import { MODE_COOKIE, type Mode } from "@/theme/mode";
import { Providers } from "./providers";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const store = await cookies();
  const locales = loadLocales();
  const wanted = store.get(LOCALE_COOKIE)?.value;
  const locale =
    locales.find((item) => item.code === wanted) ??
    locales.find((item) => item.code === DEFAULT_LOCALE);
  if (!locale) throw new Error(`Missing default locale: ${DEFAULT_LOCALE}`);
  const mode: Mode = store.get(MODE_COOKIE)?.value === "dark" ? "dark" : "light";

  return (
    <html lang={locale.code} dir={locale.dir} data-theme={mode}>
      <body>
        <Providers
          key={locale.code}
          locale={locale}
          languages={locales.map(({ code, name }) => ({ code, name }))}
          initialMode={mode}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}

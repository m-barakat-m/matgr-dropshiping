"use client";

import { useTranslation } from "react-i18next";

export const CONTENT_ID = "content";

/** أول ما يصل إليه Tab، ويظهر عند التركيز فقط */
export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a href={`#${CONTENT_ID}`}
      className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-on-primary print:hidden">
      {t("common.skipToContent")}
    </a>
  );
}

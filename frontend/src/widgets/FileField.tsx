"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

/** يستبدل نص المتصفح الأصلي بنصوص مترجمة */
export function FileField({ label, onChange, ...props }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const [names, setNames] = useState("");

  return (
    <div className="flex flex-col gap-1">
      <span id={`${id}-label`}>{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <input
          {...props}
          id={id}
          type="file"
          className="peer sr-only"
          aria-labelledby={`${id}-label`}
          onChange={(event) => {
            setNames(Array.from(event.target.files ?? [], (file) => file.name).join(", "));
            onChange?.(event);
          }}
        />
        <label
          htmlFor={id}
          className="flex min-h-11 cursor-pointer items-center rounded-md border border-input bg-surface px-4 peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
        >
          {t("common.chooseFile")}
        </label>
        <span className="text-sm text-muted">{names || t("common.noFile")}</span>
      </div>
    </div>
  );
}

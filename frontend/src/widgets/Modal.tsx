"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export interface OverlayProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

const variants = {
  center: "m-auto w-[min(28rem,calc(100%-2rem))] rounded-lg",
  side: "my-0 ms-0 me-auto h-dvh max-h-none w-72",
};

/** عنصر dialog يوفر حبس التركيز والإغلاق بمفتاح Escape */
export function Modal({ open, title, onClose, children, variant = "center" }: OverlayProps & { variant?: keyof typeof variants }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className={`border border-line bg-bg p-4 text-text shadow-lg backdrop:bg-black/50 ${variants[variant]}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <button type="button" className="min-h-11 min-w-11" aria-label={t("common.close")} onClick={onClose}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

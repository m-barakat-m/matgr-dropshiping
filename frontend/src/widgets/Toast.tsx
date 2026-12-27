"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

type Tone = "success" | "danger";
interface Toast {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<((message: string, tone?: Tone) => void) | null>(null);
const tones = { success: "border-success", danger: "border-danger" };
const SUCCESS_MS = 6000;

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast requires ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((item) => item.id !== id)), []);
  const show = useCallback((message: string, tone: Tone = "success") => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { id, message, tone }]);
    if (tone === "success") setTimeout(() => dismiss(id), SUCCESS_MS);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* رسائل الخطأ لا تختفي تلقائياً حتى يتمكن المستخدم من قراءتها */}
      <div aria-live="polite" className="fixed bottom-4 end-4 flex flex-col gap-2 print:hidden">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 rounded-md border-2 bg-surface p-3 shadow-lg ${tones[toast.tone]}`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              className="min-h-11 min-w-11"
              aria-label={t("common.close")}
              onClick={() => dismiss(toast.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

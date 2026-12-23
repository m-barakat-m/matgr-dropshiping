"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

type Tone = "success" | "danger";
interface Toast {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<((message: string, tone?: Tone) => void) | null>(null);
const tones = { success: "border-success", danger: "border-danger" };

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast requires ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((message: string, tone: Tone = "success") => {
    setToasts((current) => [...current, { id: (current.at(-1)?.id ?? 0) + 1, message, tone }]);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* لا تختفي تلقائياً حتى يتمكن المستخدم من قراءتها */}
      <div aria-live="polite" className="fixed bottom-4 end-4 flex flex-col gap-2">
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
              onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

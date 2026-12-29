"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface Props {
  /** اسم الزر لقارئ الشاشة، ويبدأ بالنص الظاهر فيه */
  label: string;
  trigger: ReactNode;
  children: ReactNode;
}

/** لوحة منسدلة (disclosure): تُغلق بـ Escape، وبالضغط خارجها، وعند تغير الصفحة */
export function Menu({ label, trigger, children }: Props) {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string>();
  const open = openAt === pathname;
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpenAt(undefined);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenAt(undefined);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" aria-label={label} aria-expanded={open} aria-controls={id}
        onClick={() => setOpenAt(open ? undefined : pathname)}
        className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-bg py-1 ps-1 pe-3 hover:bg-surface">
        {trigger}
      </button>
      <div id={id} hidden={!open}
        className="absolute end-0 z-30 mt-2 w-64 rounded-lg border border-line bg-bg p-2 shadow-lg">
        {children}
      </div>
    </div>
  );
}

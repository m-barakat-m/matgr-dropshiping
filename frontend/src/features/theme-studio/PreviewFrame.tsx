"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Mode } from "@/features/theme-config/model";
import { SegmentedControl } from "@/widgets/SegmentedControl";

const devices = { mobile: 390, tablet: 768, desktop: 1280 } as const;
type Device = keyof typeof devices;
const HEIGHT = 640;

/** المتجر الحقيقي داخل إطار بعرض الجهاز، مصغراً ليتسع */
export function PreviewFrame({ path }: { path: string }) {
  const { t } = useTranslation();
  const [device, setDevice] = useState<Device>("mobile");
  const [mode, setMode] = useState<Mode>("light");
  const [available, setAvailable] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const width = devices[device];
  const scale = available ? Math.min(1, available / width) : 1;

  return (
    <section aria-label={t("themeStudio.livePreview")} className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <SegmentedControl label={t("themeStudio.device")} value={device} onChange={setDevice}
          options={(Object.keys(devices) as Device[]).map((value) => ({ value, label: t(`themeStudio.devices.${value}`) }))} />
        <SegmentedControl label={t("themeStudio.mode")} value={mode} onChange={setMode}
          options={(["light", "dark"] as const).map((value) => ({ value, label: t(`themes.modes.${value}`) }))} />
      </div>
      <div ref={box} dir="ltr" className="overflow-hidden rounded-lg border border-line bg-surface" style={{ height: HEIGHT }}>
        <iframe title={t("themeStudio.livePreview")} src={`${path}?preview=draft&mode=${mode}`}
          className="origin-top-left border-0"
          style={{ width, height: HEIGHT / scale, transform: `scale(${scale})`, marginInlineStart: Math.max(0, (available - width) / 2) }} />
      </div>
    </section>
  );
}

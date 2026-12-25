import { useEffect, useState } from "react";
import { listGovernorates, type Place } from "./api";
import { sampleGovernorates } from "./sample";

/** محافظات الدول المطلوبة، وتُحمل كل دولة مرة واحدة */
export function useGovernorates(storeId: string | undefined, countryIds: string[]) {
  const [loaded, setLoaded] = useState<Record<string, Place[]>>({});
  const missing = storeId ? countryIds.filter((id) => !loaded[id]).join(",") : "";

  useEffect(() => {
    if (!missing) return;
    let active = true;
    for (const id of missing.split(",")) {
      // عند الفشل تبقى القائمة غير محملة، ويُعاد الطلب عند تغير الدول
      listGovernorates(id)
        .then((list) => active && setLoaded((current) => ({ ...current, [id]: list })))
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [missing]);

  return storeId ? loaded : sampleGovernorates;
}

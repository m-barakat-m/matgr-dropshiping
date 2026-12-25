import { useEffect, useState } from "react";
import { listRoles } from "./api";
import { roles as sample, type Role } from "./model";

/** دون متجر (وضع المعاينة) تُعرض أدوار النسخة المحلية */
export function useRoles(storeId: string | undefined) {
  const [result, setResult] = useState<{ roles?: Role[]; failure?: unknown }>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    // القائمة السابقة تبقى أثناء إعادة التحميل
    listRoles(storeId)
      .then((roles) => active && setResult({ roles }))
      .catch((failure: unknown) => active && setResult({ failure }));
    return () => {
      active = false;
    };
  }, [storeId, attempt]);

  const reload = () => setAttempt((value) => value + 1);
  return storeId ? { ...result, reload } : { roles: sample, failure: undefined, reload };
}

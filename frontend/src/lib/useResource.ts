import { useEffect, useState } from "react";

/**
 * تحميل بيانات بمفتاح. دون مفتاح (وضع المعاينة) تُعرض البيانات التجريبية.
 * load يجب أن تكون دالة ثابتة خارج المكون.
 */
export function useResource<T>(key: string | undefined, load: (key: string) => Promise<T>, sample: T) {
  const [result, setResult] = useState<{ data?: T; failure?: unknown }>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === undefined) return;
    let active = true;
    // البيانات السابقة تبقى أثناء إعادة التحميل
    load(key)
      .then((data) => active && setResult({ data }))
      .catch((failure: unknown) => active && setResult({ failure }));
    return () => {
      active = false;
    };
  }, [key, load, attempt]);

  const reload = () => setAttempt((value) => value + 1);
  return key === undefined ? { data: sample, failure: undefined, reload } : { ...result, reload };
}

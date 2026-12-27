import { useCallback, useRef } from "react";

/** نفس المفتاح لإعادة إرسال نفس الطلب، ومفتاح جديد إذا تغير محتواه */
export function useIdempotencyKey() {
  const last = useRef({ body: "", key: "" });
  return useCallback((body: string) => {
    if (last.current.body !== body) {
      // getRandomValues تعمل أيضاً خارج https، بخلاف randomUUID
      const key = Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16).padStart(8, "0")).join("");
      last.current = { body, key };
    }
    return last.current.key;
  }, []);
}

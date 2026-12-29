import { useCallback, useSyncExternalStore } from "react";
import { parseCart, setQuantity, type CartLine } from "./cart";

const empty: CartLine[] = [];
/** الذاكرة هي المرجع، والتخزين قد يكون محجوباً */
const carts = new Map<string, CartLine[]>();
const listeners = new Set<() => void>();

function read(key: string): CartLine[] {
  let lines = carts.get(key);
  if (!lines) {
    try {
      lines = parseCart(window.localStorage.getItem(key));
    } catch {
      lines = empty;
    }
    carts.set(key, lines);
  }
  return lines;
}

function write(key: string, lines: CartLine[]) {
  carts.set(key, lines);
  try {
    window.localStorage.setItem(key, JSON.stringify(lines));
  } catch {
    // تبقى السلة في الذاكرة حتى إغلاق الصفحة
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // تعديل من تبويب آخر
  const onStorage = () => {
    carts.clear();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** سلة مستقلة لكل متجر */
export function useCart(subdomain: string) {
  const key = `cart:${subdomain}`;
  const lines = useSyncExternalStore(subscribe, () => read(key), () => empty);
  const set = useCallback(
    (item: Pick<CartLine, "slug" | "values">, quantity: number) => write(key, setQuantity(read(key), item, quantity)),
    [key],
  );
  const clear = useCallback(() => write(key, empty), [key]);
  return { lines, set, clear };
}

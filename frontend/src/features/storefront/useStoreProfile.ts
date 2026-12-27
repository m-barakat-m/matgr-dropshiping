import { useSyncExternalStore } from "react";
import { API_URL, request } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { parseProfile, type StoreProfile } from "./profile";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; profile: StoreProfile | null }>();
const draftKey = (subdomain: string) => `store-profile:${subdomain}`;

function readDraft(subdomain: string): StoreProfile | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(draftKey(subdomain));
  } catch {
    // التخزين محجوب
  }
  const cached = cache.get(subdomain);
  if (cached?.raw === raw) return cached.profile;
  let profile: StoreProfile | null = null;
  try {
    if (raw) profile = parseProfile(JSON.parse(raw));
  } catch {
    // مسودة تالفة
  }
  cache.set(subdomain, { raw, profile });
  return profile;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** يرجع false إن رفض المتصفح الحفظ */
export function saveDraft(subdomain: string, profile: StoreProfile | null): boolean {
  try {
    if (profile) window.localStorage.setItem(draftKey(subdomain), JSON.stringify(profile));
    else window.localStorage.removeItem(draftKey(subdomain));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

export const useDraft = (subdomain: string) =>
  useSyncExternalStore(subscribe, () => readDraft(subdomain), () => null);

const empty: StoreProfile = {};
/** المسار غير منفذ في الخادم بعد، فالفشل يعني الهوية الافتراضية */
const load = (subdomain: string) =>
  request<unknown>(`/storefront/${encodeURIComponent(subdomain)}`).then(parseProfile, () => empty);

/** المنشور من الخادم، وفوقه مسودة المعاينة في هذا المتصفح */
export function useStoreProfile(subdomain: string) {
  const published = useResource(API_URL ? subdomain : undefined, load, empty);
  const draft = useDraft(subdomain);
  return { profile: draft ?? published.data ?? empty, isDraft: draft !== null, loading: !published.data };
}

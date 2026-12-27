import type { Tracking } from "@/features/tracking/api";
import { createClient, type User } from "@/lib/api";

export type CustomerOrder = Tracking & { id: string };

const clients = new Map<string, ReturnType<typeof createClient>>();

/** حساب العميل خاص بكل متجر، حسب docs/02 | Customer Auth */
export function customerApi(subdomain: string) {
  const base = `/storefront/${encodeURIComponent(subdomain)}`;
  let client = clients.get(subdomain);
  if (!client) {
    client = createClient(`${base}/auth/refresh`);
    clients.set(subdomain, client);
  }
  const { setSession, hasAccessToken, refreshSession, request } = client;
  const post = <T = void>(path: string, body?: unknown, csrf?: boolean) =>
    request<T>(`${base}/auth/${path}`, { method: "POST", body, csrf });

  return {
    /** يستعيد الجلسة من الكوكي ثم يرجع العميل */
    async me() {
      if (!hasAccessToken()) await refreshSession();
      return (await request<{ user: User }>(`${base}/auth/me`)).user;
    },
    async login(email: string, password: string) {
      setSession(await post<Parameters<typeof setSession>[0]>("login", { email, password }));
    },
    register: (name: string, email: string, password: string, locale: string) =>
      post("register", { name, email, password, locale }),
    async logout() {
      await post("logout", undefined, true);
      setSession(null);
    },
    forgotPassword: (email: string) => post("forgot-password", { email }),
    resetPassword: (token: string, password: string) => post("reset-password", { token, password }),
    /** العميل المسجل يُربط الطلب بحسابه، والزائر يشتري دون حساب */
    async placeOrder<T>(body: unknown) {
      if (!hasAccessToken()) await refreshSession().catch(() => {});
      return request<T>(`${base}/orders`, { method: "POST", body });
    },
    orders: () => request<CustomerOrder[]>(`${base}/orders`),
  };
}

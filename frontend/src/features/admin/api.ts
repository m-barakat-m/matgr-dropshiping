import { adminClient, type PageMeta } from "@/lib/api";
import type { AdminMe, AdminSession } from "./types";

type QueryValue = string | number | boolean | undefined | null;

/** يبني query string ويتجاهل القيم الفارغة */
export function withQuery(path: string, params: Record<string, QueryValue> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export const adminApi = {
  async login(email: string, password: string): Promise<AdminSession> {
    const session = await adminClient.request<AdminSession>("/admin/auth/login", {
      method: "POST",
      body: { email, password },
    });
    adminClient.setSession({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user: session.user,
    });
    return session;
  },

  me: () => adminClient.request<AdminMe>("/admin/auth/me"),

  async logout(): Promise<void> {
    try {
      await adminClient.request("/admin/auth/logout", { method: "POST", csrf: true });
    } finally {
      // لا يبقى الرمز في الذاكرة حتى لو فشل الطلب
      adminClient.setSession(null);
    }
  },

  get<T>(path: string, params?: Record<string, QueryValue>): Promise<T> {
    return adminClient.request<T>(withQuery(path, params));
  },

  page<T>(path: string, params?: Record<string, QueryValue>): Promise<{ data: T; meta?: PageMeta }> {
    return adminClient.requestPage<T>(withQuery(path, params));
  },

  post<T>(path: string, body: unknown): Promise<T> {
    return adminClient.request<T>(path, { method: "POST", body });
  },

  patch<T>(path: string, body: unknown): Promise<T> {
    return adminClient.request<T>(path, { method: "PATCH", body });
  },

  put<T>(path: string, body: unknown): Promise<T> {
    return adminClient.request<T>(path, { method: "PUT", body });
  },
};

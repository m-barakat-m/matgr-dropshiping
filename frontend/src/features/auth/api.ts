import { API_URL, request, setSession, type User } from "@/lib/api";

export async function login(email: string, password: string): Promise<void> {
  setSession(await request("/auth/login", { method: "POST", body: { email, password } }));
}

export async function register(name: string, email: string, password: string, locale: string, referralCode?: string): Promise<void> {
  await request<{ user: User }>("/auth/register", { method: "POST", body: { name, email, password, locale, referralCode } });
}

export async function logout(): Promise<void> {
  await request("/auth/logout", { method: "POST", csrf: true });
  setSession(null);
}

export const verifyEmail = (token: string) =>
  request<void>("/auth/verify-email", { method: "POST", body: { token } });

export const forgotPassword = (email: string) =>
  request<void>("/auth/forgot-password", { method: "POST", body: { email } });

export const resetPassword = (token: string, password: string) =>
  request<void>("/auth/reset-password", { method: "POST", body: { token, password } });

export const googleUrl = `${API_URL}/auth/google?returnTo=/dashboard`;

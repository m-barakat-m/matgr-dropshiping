/** عميل API حسب docs/02-api-contracts.md */
export const API_URL = process.env.NEXT_PUBLIC_API_URL;

export interface FieldError {
  field: string;
  code: string;
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly details: FieldError[] = [],
  ) {
    super(code);
  }
}

export interface User {
  id: string;
  name: string;
  email: string;
  locale: string;
}

interface Session {
  accessToken: string;
  expiresIn: number;
  user: User;
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** مطلوب لـ refresh و logout */
  csrf?: boolean;
}

/**
 * جلسة مستقلة برمز في الذاكرة فقط ولا يُكتب في التخزين.
 * للتاجر جلسة، ولكل متجر جلسة عملائه، فلا يختلط رمز بآخر.
 */
export function createClient(refreshPath: string) {
  let accessToken: string | null = null;
  let refreshing: Promise<void> | null = null;

  const setSession = (session: Session | null) => {
    accessToken = session?.accessToken ?? null;
  };

  async function send<T>(path: string, { method = "GET", body, csrf }: Options): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (csrf) headers["X-CSRF"] = "1";

    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        credentials: "include",
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError("NETWORK");
    }
    if (response.status === 204 || response.status === 202) return undefined as T;

    const payload = await response.json().catch(() => null);
    if (!payload?.success) throw new ApiError(payload?.error?.code ?? "UNKNOWN", payload?.error?.details);
    return payload.data as T;
  }

  /**
   * طلب refresh واحد في كل مرة، لأن إعادة استخدام رمز قديم تلغي الجلسة.
   * navigator.locks يمنع التزامن بين التبويبات.
   */
  function refreshSession(): Promise<void> {
    const run = async () => setSession(await send<Session>(refreshPath, { method: "POST", csrf: true }));
    refreshing ??= (
      typeof navigator !== "undefined" && navigator.locks ? navigator.locks.request(refreshPath, run) : run()
    ).finally(() => {
      refreshing = null;
    }) as Promise<void>;
    return refreshing;
  }

  async function request<T>(path: string, options: Options = {}): Promise<T> {
    try {
      return await send<T>(path, options);
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== "TOKEN_EXPIRED") throw error;
      await refreshSession();
      return send<T>(path, options);
    }
  }

  return { setSession, hasAccessToken: () => accessToken !== null, refreshSession, request };
}

/** جلسة التاجر */
export const { setSession, hasAccessToken, refreshSession, request } = createClient("/auth/refresh");

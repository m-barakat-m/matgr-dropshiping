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

  async function call(path: string, { method = "GET", body, csrf }: Options): Promise<Response> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (csrf) headers["X-CSRF"] = "1";

    try {
      return await fetch(`${API_URL}${path}`, {
        method,
        headers,
        credentials: "include",
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError("NETWORK");
    }
  }

  async function failure(response: Response): Promise<ApiError> {
    const payload = await response.json().catch(() => null);
    return new ApiError(payload?.error?.code ?? "UNKNOWN", payload?.error?.details);
  }

  async function send<T>(path: string, options: Options): Promise<T> {
    const response = await call(path, options);
    if (response.status === 204 || response.status === 202) return undefined as T;

    const payload = await response.clone().json().catch(() => null);
    if (!payload?.success) throw await failure(response);
    return payload.data as T;
  }

  /** للملفات النصية مثل CSV، والأخطاء تبقى JSON */
  async function sendText(path: string): Promise<string> {
    const response = await call(path, {});
    if (!response.ok) throw await failure(response);
    return response.text();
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

  async function renewing<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== "TOKEN_EXPIRED") throw error;
      await refreshSession();
      return run();
    }
  }

  const request = <T>(path: string, options: Options = {}) => renewing(() => send<T>(path, options));
  const requestText = (path: string) => renewing(() => sendText(path));

  return { setSession, hasAccessToken: () => accessToken !== null, refreshSession, request, requestText };
}

/** جلسة التاجر */
export const { setSession, hasAccessToken, refreshSession, request, requestText } = createClient("/auth/refresh");

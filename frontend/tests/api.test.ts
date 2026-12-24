import { afterEach, describe, expect, it, vi } from "vitest";
import { errorKey } from "@/features/auth/errors";
import { can } from "@/features/session/permissions";
import { ApiError, request, setSession } from "@/lib/api";

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const session = { success: true, data: { accessToken: "new", expiresIn: 900, user: {} } };
const expired = { success: false, error: { code: "TOKEN_EXPIRED" } };

afterEach(() => {
  setSession(null);
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("refreshes once for parallel expired requests, then retries with the new token", async () => {
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/auth/refresh")) return reply(200, session);
      const headers = init.headers as Record<string, string>;
      return headers.Authorization === "Bearer new" ? reply(200, { success: true, data: 1 }) : reply(401, expired);
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(Promise.all([request("/a"), request("/b")])).resolves.toEqual([1, 1]);
    const refreshes = fetchMock.mock.calls.filter(([url]) => url.endsWith("/auth/refresh"));
    expect(refreshes).toHaveLength(1);
    expect(refreshes[0]?.[1]).toMatchObject({ credentials: "include", headers: { "X-CSRF": "1" } });
  });

  it("surfaces the server error code", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(409, { success: false, error: { code: "EMAIL_TAKEN" } })));
    await expect(request("/auth/register")).rejects.toMatchObject({ code: "EMAIL_TAKEN" });
  });

  it("reports network failures and maps unknown codes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    await expect(request("/x")).rejects.toMatchObject({ code: "NETWORK" });
    expect(errorKey(new ApiError("SOMETHING_NEW"))).toBe("errors.UNKNOWN");
  });
});

describe("can", () => {
  it("allows only listed permissions once signed in", () => {
    expect(can(["orders:read"], "orders:read")).toBe(true);
    expect(can([], "wallet:read")).toBe(false);
    expect(can(undefined, "wallet:read")).toBe(true);
  });
});

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { errorKey } from "@/features/auth/errors";
import { API_URL, ApiError, adminClient } from "@/lib/api";
import { adminApi } from "./api";
import { sessionCodes } from "./model";
import type { AdminMe } from "./types";

export type AdminAuthState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "ready"; admin: AdminMe }
  | { status: "error"; messageKey: string };

const signedOutCodes = [...sessionCodes, "CSRF_INVALID", "FORBIDDEN"];

/** يتحقق من جلسة الأدمن عبر كوكي التجديد المستقلة عن جلسة التاجر */
export function useAdminAuth() {
  const [state, setState] = useState<AdminAuthState>(() =>
    API_URL ? { status: "loading" } : { status: "error", messageKey: "admin.apiMissing" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!API_URL) return;
    let active = true;

    const signIn = async () => {
      try {
        if (!adminClient.hasAccessToken()) await adminClient.refreshSession();
        const admin = await adminApi.me();
        if (active) setState({ status: "ready", admin });
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && signedOutCodes.includes(error.code)) {
          adminClient.setSession(null);
          setState({ status: "signedOut" });
        } else {
          setState({ status: "error", messageKey: errorKey(error) });
        }
      }
    };

    void signIn();
    return () => {
      active = false;
    };
  }, [attempt]);

  return {
    state,
    retry() {
      setState({ status: "loading" });
      setAttempt((value) => value + 1);
    },
  };
}

const AdminContext = createContext<AdminMe | null>(null);

export function AdminProvider({ admin, children }: { admin: AdminMe; children: ReactNode }) {
  return <AdminContext.Provider value={admin}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminMe {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error("useAdmin must be used inside the admin shell");
  return admin;
}

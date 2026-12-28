"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { errorKey } from "@/features/auth/errors";
import { API_URL, ApiError, hasAccessToken, refreshSession, request, type User } from "@/lib/api";
import type { Membership } from "./permissions";

export interface Me {
  user: User;
  stores: Membership[];
}

type State = { status: "preview" | "loading" } | { status: "ready"; me: Me } | { status: "error"; messageKey: string };

const signedOut = ["UNAUTHENTICATED", "TOKEN_EXPIRED", "REFRESH_REUSED"];

export function useSession() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: API_URL ? "loading" : "preview" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!API_URL) return;
    let active = true;
    // لا refresh مع كل تنقل: حد طلبات Auth هو 10 في الدقيقة
    (hasAccessToken() ? Promise.resolve() : refreshSession())
      .then(() => request<Me>("/auth/me"))
      .then((me) => active && setState({ status: "ready", me }))
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && signedOut.includes(error.code)) router.replace("/login");
        else setState({ status: "error", messageKey: errorKey(error) });
      });
    return () => {
      active = false;
    };
  }, [router, attempt]);

  return {
    state,
    retry() {
      setState({ status: "loading" });
      setAttempt((value) => value + 1);
    },
  };
}

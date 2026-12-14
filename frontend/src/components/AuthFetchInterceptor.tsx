"use client";

import { useEffect } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

/**
 * Globally attaches the stored Bearer token to all client-side `fetch` calls
 * targeting the backend API so individual pages never hit 401 due to a missing header.
 */
export function AuthFetchInterceptor() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as typeof window & { __authFetchPatched?: boolean };
    if (win.__authFetchPatched) return;
    win.__authFetchPatched = true;

    const originalFetch = window.fetch.bind(window);

    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      const isApiRequest =
        url.startsWith(API_URL) || url.startsWith("/api/");

      if (isApiRequest) {
        const token =
          localStorage.getItem("token") || sessionStorage.getItem("token");

        if (token) {
          const headers = new Headers(init?.headers);
          if (!headers.has("Authorization")) {
            headers.set("Authorization", `Bearer ${token}`);
          }
          return originalFetch(input, { ...init, headers });
        }
      }

      return originalFetch(input, init);
    };
  }, []);

  return null;
}

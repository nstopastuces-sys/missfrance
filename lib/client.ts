"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000), ...init });
  } catch {
    throw new RequestError("Connexion interrompue. Vérifie le réseau puis réessaie.", 0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload === null) {
    throw new RequestError(payload?.error ?? "Le jeu est indisponible pour le moment.", response.status);
  }
  return payload as T;
}

export function send<T>(url: string, body: unknown) {
  return requestJson<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function usePolling<T>(url: string, interval = 4500) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<RequestError | null>(null);
  const epoch = useRef(0);
  const fetching = useRef(false);
  const refresh = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    const version = epoch.current;
    try {
      const current = await requestJson<T>(url);
      if (version === epoch.current) {
        setData(current);
        setError(null);
      }
    } catch (error) {
      if (version === epoch.current) setError(error as RequestError);
    } finally {
      fetching.current = false;
    }
  }, [url]);
  useEffect(() => {
    void refresh();
    const check = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const id = window.setInterval(check, interval);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [interval, refresh]);

  function accept(value: T | null) {
    epoch.current += 1;
    setData(value);
    setError(null);
  }

  return { data, error, refresh, accept };
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Une erreur est survenue. Réessaie.";
}

export async function copyLink(url: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(url);
    return true;
  }
  window.prompt("Copie ce lien", url);
  return false;
}

export function browserUuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

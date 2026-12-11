"use client";

import { useEffect } from "react";

/** Registra o service worker (só em produção, para não atrapalhar o desenvolvimento). */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Sem service worker o app funciona igual, só não tem a tela offline.
    });
  }, []);
  return null;
}

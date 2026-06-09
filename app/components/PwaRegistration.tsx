"use client";

import { useEffect } from "react";

export function PwaRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV === "development") {
      Promise.all([
        navigator.serviceWorker
          .getRegistrations()
          .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister()))),
        "caches" in window
          ? caches
              .keys()
              .then((keys) =>
                Promise.all(keys.filter((key) => key.startsWith("sgago-")).map((key) => caches.delete(key)))
              )
          : Promise.resolve([]),
      ]).catch((err) => console.warn("SW cleanup failed:", err));
      return;
    }

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch((err) => console.warn("SW registration failed:", err));
  }, []);

  return null;
}

import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { db, ensureSeeded } from "@/data";
import { usePack } from "@/pack";
import { router } from "@/routes";

declare global {
  interface Window {
    /** Development only: lets the test and screenshot scripts read the local database. */
    __xoworoni?: { db: typeof db; lastResult?: unknown };
  }
}

export function App() {
  const pack = usePack();
  useEffect(() => {
    if (import.meta.env.DEV) window.__xoworoni = { db };
    void ensureSeeded(pack);
  }, [pack]);
  return <RouterProvider router={router} />;
}

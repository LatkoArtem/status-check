"use client";

import { useHydrated } from "~/hooks/use-auth-form";

/** Keeps the buttons and fields inside disabled until they can react to a click. */
export function Controls({ children }: { children: React.ReactNode }) {
  const ready = useHydrated();
  return (
    <fieldset disabled={!ready} role="presentation" className="contents">
      {children}
    </fieldset>
  );
}

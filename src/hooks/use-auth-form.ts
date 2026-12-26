"use client";

import { useSyncExternalStore } from "react";

/** False until React has taken over the page: an earlier click is lost or reloads it. */
export const useHydrated = () =>
  useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

/**
 * The sign-in fields keep their own value. With a value in React state, text
 * typed or filled in before the page is ready would be erased. They have no
 * `name` on purpose, so the browser can never put a password into the address.
 */
export const field = (form: HTMLFormElement, id: string) =>
  form.elements.namedItem(id) as HTMLInputElement;

import { create } from "zustand";
import { persist } from "zustand/middleware";

const KEY = "sc-nav";

/** Puts the state of the side menu on <html>, where the styles look for it. */
export const showNav = (collapsed: boolean) =>
  document.documentElement.setAttribute("data-nav", collapsed ? "collapsed" : "open");

/** The same before the first paint, so that the page does not jump. */
export const NAV_SCRIPT = `try{if(localStorage.getItem("${KEY}").includes('"collapsed":true'))document.documentElement.setAttribute("data-nav","collapsed")}catch{}`;

export const useNav = create<{ collapsed: boolean; toggle: () => void }>()(
  persist(
    (set, get) => ({
      collapsed: false,
      toggle: () => {
        set({ collapsed: !get().collapsed });
        showNav(get().collapsed);
      },
    }),
    { name: KEY },
  ),
);

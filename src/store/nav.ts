import { create } from "zustand";
import { persist } from "zustand/middleware";

const KEY = "sc-nav";

/** A tablet has no room for the open menu next to a month, so there it starts folded. */
const NARROW = 1024;

/** Puts the state of the side menu on <html>, where the styles look for it. */
export const showNav = (collapsed: boolean) =>
  document.documentElement.setAttribute("data-nav", collapsed ? "collapsed" : "open");

/** The same before the first paint, so that the page does not jump. */
export const NAV_SCRIPT = `try{const s=localStorage.getItem("${KEY}");if(s?s.includes('"collapsed":true'):innerWidth<${NARROW})document.documentElement.setAttribute("data-nav","collapsed")}catch{}`;

type Nav = { collapsed: boolean; toggle: () => void };

export const useNav = create<Nav>()(
  persist(
    (set, get) => ({
      collapsed: false,
      toggle: () => {
        set({ collapsed: !get().collapsed });
        showNav(get().collapsed);
      },
    }),
    {
      name: KEY,
      // Called with nothing saved too. The first render still gets `false`, like the server.
      merge: (saved, state) => ({ ...state, collapsed: (saved as Nav | undefined)?.collapsed ?? innerWidth < NARROW }),
    },
  ),
);

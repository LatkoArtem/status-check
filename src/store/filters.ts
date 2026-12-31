import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { type CommitmentStatus } from "~/server/db/schema";

interface FiltersState {
  projectIds: string[];
  checkerIds: string[];
  statuses: CommitmentStatus[];
  /** The quick search in the header. Unlike the filters it does not outlive a reload. */
  query: string;
  setQuery: (query: string) => void;
  setProjectIds: (ids: string[]) => void;
  setCheckerIds: (ids: string[]) => void;
  setStatuses: (statuses: CommitmentStatus[]) => void;
  clearAll: () => void;
}

export const useFiltersStore = create<FiltersState>()(
  persist(
    (set) => ({
      projectIds: [],
      checkerIds: [],
      statuses: [],
      query: "",
      setQuery: (query) => set({ query }),
      setProjectIds: (ids) => set({ projectIds: ids }),
      setCheckerIds: (ids) => set({ checkerIds: ids }),
      setStatuses: (statuses) => set({ statuses }),
      clearAll: () => set({ projectIds: [], checkerIds: [], statuses: [], query: "" }),
    }),
    {
      name: "sc-filters",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        projectIds: s.projectIds,
        checkerIds: s.checkerIds,
        statuses: s.statuses,
      }),
    },
  ),
);

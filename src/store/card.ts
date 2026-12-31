import { create } from "zustand";

/** An existing commitment, or a new one, on a chosen day or not. */
interface Card {
  id?: string;
  date?: Date;
}

/** Which card is open. The button in the header, a row, a day and a notification open it. */
export const useCard = create<{
  card: Card | null;
  open: (card: Card) => void;
  close: () => void;
}>((set) => ({
  card: null,
  open: (card) => set({ card }),
  close: () => set({ card: null }),
}));

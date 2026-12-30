import { create } from "zustand";

export interface ToastAction {
  label: string;
  run: () => void;
}

interface Toast {
  id: string;
  type: "success" | "error";
  title: string;
  action?: ToastAction;
}

interface ToastStore {
  toasts: Toast[];
  add: (toast: Omit<Toast, "id">) => void;
  remove: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],
  add: (toast) => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { id, ...toast }] }));
    // It waits for a pointer or a focus that is on the messages.
    const leave = () => {
      if (document.querySelector(".toaster:is(:hover, :focus-within)")) setTimeout(leave, 1000);
      else get().remove(id);
    };
    // Long enough to read it, move to the button and press it.
    setTimeout(leave, toast.action ? 8000 : 3500);
  },
  remove: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function useToast() {
  const add = useToastStore((s) => s.add);
  return {
    success: (title: string, action?: ToastAction) => add({ type: "success", title, action }),
    error: (title: string) => add({ type: "error", title }),
  };
}

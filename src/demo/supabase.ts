/**
 * Stands in for both files of src/lib/supabase in the browser demo. "Signing in" is
 * a choice between the two demo accounts of supabase/seed.sql, kept for the tab.
 */
const PEOPLE: Record<string, string> = {
  "admin@demo.example": "a0000000-0000-4000-8000-000000000001",
  "member@demo.example": "a0000000-0000-4000-8000-000000000002",
};
const KEY = "sc-demo-person";

const channel = { on: () => channel, subscribe: () => channel };

const client = {
  auth: {
    // A page opened by its address, without the sign-in page before it, shows the admin.
    getUser: () =>
      Promise.resolve({
        data: { user: { id: sessionStorage.getItem(KEY) ?? PEOPLE["admin@demo.example"]! } },
      }),
    signInWithPassword: async ({ email }: { email: string }) => {
      sessionStorage.setItem(KEY, PEOPLE[email]!);
      // Starts the database, so that the calendar opens with its data.
      const error = await import("./db").then(
        () => null,
        (reason: unknown) => reason,
      );
      return { error };
    },
    signUp: () => Promise.resolve({ data: null, error: new Error("There is no registration here") }),
  },
  channel: () => channel,
  removeChannel: () => undefined,
};

export const createClient = () => client;

import type { CreateUserInput, User } from "@hackfusion/shared";
import { create } from "zustand";
import { api } from "@/lib/api";

interface UserState {
  users: User[];
  isLoading: boolean;
  error: string | null;
  fetchUsers: () => Promise<void>;
  /** Resolves to `true` when the user was created. */
  addUser: (input: CreateUserInput) => Promise<boolean>;
}

const toMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";

// A module-level store is only safe for data loaded in the browser. To seed a
// store from a Server Component, create one per request with a context provider.
export const useUserStore = create<UserState>()((set) => ({
  users: [],
  isLoading: false,
  error: null,

  fetchUsers: async () => {
    set({ isLoading: true, error: null });
    try {
      set({ users: await api.getUsers(), isLoading: false });
    } catch (error) {
      set({ error: toMessage(error), isLoading: false });
    }
  },

  addUser: async (input) => {
    set({ error: null });
    try {
      const user = await api.createUser(input);
      set((state) => ({ users: [user, ...state.users] }));
      return true;
    } catch (error) {
      set({ error: toMessage(error) });
      return false;
    }
  },
}));

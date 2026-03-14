// lib/store.ts
import { create } from "zustand";

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "manager" | "staff";
}

interface AuthStore {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  init: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  setAuth: (user, token) => {
    localStorage.setItem("ci_token", token);
    localStorage.setItem("ci_user", JSON.stringify(user));
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem("ci_token");
    localStorage.removeItem("ci_user");
    set({ user: null, token: null });
    window.location.href = "/login";
  },
  init: () => {
    const token = localStorage.getItem("ci_token");
    const userStr = localStorage.getItem("ci_user");
    if (token && userStr) {
      set({ token, user: JSON.parse(userStr) });
    }
  },
}));

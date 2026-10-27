import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";

export type ThemeName =
  | "antigravity"
  | "patient-sky"
  | "doctor-light"
  | "doctor-dark"
  | "doctor-sepia";

interface ThemeContextType {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  availableThemes: ThemeName[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const STORAGE_KEY = "kst-theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const initialTheme = (): ThemeName => {
    const stored = localStorage.getItem(STORAGE_KEY) as ThemeName | null;
    if (stored) return stored;
    return "antigravity";
  };

  const [theme, setThemeState] = useState<ThemeName>(initialTheme);

  // Re-evaluate when user role changes
  useEffect(() => {
    if (!user) return;
    const stored = localStorage.getItem(STORAGE_KEY) as ThemeName | null;
    if (stored) {
      setThemeState(stored);
    } else {
      setThemeState("antigravity");
    }
  }, [user?.role]);

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark");
    root.removeAttribute("data-theme");
    if (theme === "doctor-dark" || theme === "antigravity") {
      // antigravity + doctor-dark are both dark surfaces
      if (theme === "doctor-dark") root.classList.add("dark");
      else root.setAttribute("data-theme", theme);
    } else {
      root.setAttribute("data-theme", theme);
    }
  }, [theme]);

  const setTheme = (t: ThemeName) => {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEY, t);
  };

  // Patient: antigravity (default) + sky-blue (calmer alternative)
  // Therapist: antigravity + light + dark + sepia
  const availableThemes: ThemeName[] =
    user?.role === "patient"
      ? ["antigravity", "patient-sky"]
      : ["antigravity", "doctor-light", "doctor-dark", "doctor-sepia"];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, availableThemes }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

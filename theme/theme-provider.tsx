"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  ThemeProvider as ColorModeProvider,
  useTheme as useColorMode,
} from "next-themes";

type ThemeMode = "light" | "dark";
type ThemeVariant = "energy" | "calm" | "premium";

type ThemeContextType = {
  mode: ThemeMode;
  variant: ThemeVariant;
  setMode: (mode: ThemeMode) => void;
  setVariant: (variant: ThemeVariant) => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ColorModeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      storageKey="theme-mode"
    >
      <ThemeVariantProvider>{children}</ThemeVariantProvider>
    </ColorModeProvider>
  );
}

function ThemeVariantProvider({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useColorMode();
  const mode = theme === "light" ? "light" : "dark";
  const [variant, setVariant] = useState<ThemeVariant>("energy");

  useEffect(() => {
    const root = document.documentElement;

    root.classList.remove("theme-energy", "theme-calm", "theme-premium");
    root.classList.add(`theme-${variant}`);
    localStorage.setItem("theme-variant", variant);
  }, [variant]);

  return (
    <ThemeContext.Provider value={{ mode, variant, setMode: setTheme, setVariant }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

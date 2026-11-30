"use client";

import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";

export const THEME_COLORS = {
  primary: "#2A4B3D",
  secondary: "#D8B868",
} as const;

export interface ThemeColors {
  primary: string;
  secondary: string;
}

export interface ThemeContextValue {
  colors: ThemeColors;
}

export const ThemeContext = createContext<ThemeContextValue>({
  colors: THEME_COLORS,
});

export interface ThemeProviderProps {
  children: ReactNode;
  colors?: Partial<ThemeColors>;
}

export function ThemeProvider({ children, colors }: ThemeProviderProps) {
  const resolvedColors = useMemo<ThemeColors>(
    () => ({
      primary: colors?.primary ?? THEME_COLORS.primary,
      secondary: colors?.secondary ?? THEME_COLORS.secondary,
    }),
    [colors?.primary, colors?.secondary]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--primary", resolvedColors.primary);
    root.style.setProperty("--secondary", resolvedColors.secondary);
  }, [resolvedColors.primary, resolvedColors.secondary]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: resolvedColors,
    }),
    [resolvedColors]
  );

  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

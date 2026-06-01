import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_KEY = "notes_theme_mode";

const palettes = {
  light: {
    mode: "light",
    background: "#f4f7fb",
    card: "#ffffff",
    border: "#d7e0ea",
    heading: "#123",
    text: "#1d2f45",
    mutedText: "#607080",
    secondaryText: "#334b66",
    inputBg: "#ffffff",
    inputText: "#1d2f45",
    placeholder: "#708090",
    primary: "#1565c0",
    primaryText: "#ffffff",
    danger: "#c62828",
    subtle: "#eef5ff",
  },
  dark: {
    mode: "dark",
    background: "#0e1726",
    card: "#162235",
    border: "#29425f",
    heading: "#eaf2ff",
    text: "#dbe8ff",
    mutedText: "#98adcc",
    secondaryText: "#bfd0eb",
    inputBg: "#1c2a40",
    inputText: "#eef4ff",
    placeholder: "#9ab0cf",
    primary: "#5aa8ff",
    primaryText: "#06172d",
    danger: "#ff6b6b",
    subtle: "#1e3048",
  },
};

const ThemeContext = createContext({
  mode: "light",
  theme: palettes.light,
  setMode: async () => {},
  toggleMode: async () => {},
});

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState("light");

  useEffect(() => {
    async function loadTheme() {
      try {
        const saved = await AsyncStorage.getItem(THEME_KEY);
        if (saved === "light" || saved === "dark") {
          setModeState(saved);
        }
      } catch (error) {
        console.log("Error loading theme:", error);
      }
    }

    loadTheme();
  }, []);

  async function setMode(nextMode) {
    const modeValue = nextMode === "dark" ? "dark" : "light";
    setModeState(modeValue);
    await AsyncStorage.setItem(THEME_KEY, modeValue);
  }

  async function toggleMode() {
    const nextMode = mode === "dark" ? "light" : "dark";
    await setMode(nextMode);
  }

  const value = useMemo(
    () => ({
      mode,
      theme: palettes[mode] || palettes.light,
      setMode,
      toggleMode,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeMode() {
  return useContext(ThemeContext);
}

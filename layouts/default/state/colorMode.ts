import { computed, inject, type App, type InjectionKey } from "vue";
import type { ColorMode } from "./layoutPreferences";

function createColorMode(storage: ResponsiveStorage, system: MediaQueryList) {
  const mode = computed(() => storage.layout.overallStyle);
  const isDark = computed(() => storage.layout.darkMode);

  function setMode(value: ColorMode) {
    const darkMode = value === "system" ? system.matches : value === "dark";
    storage.layout = { ...storage.layout, overallStyle: value, darkMode };
    document.documentElement.classList.toggle("dark", darkMode);
  }

  function toggleTheme() {
    setMode(isDark.value ? "light" : "dark");
  }

  return { mode, isDark, setMode, toggleTheme };
}

const modeKey: InjectionKey<ReturnType<typeof createColorMode>> = Symbol("colorMode");

export function installColorMode(app: App, storage: ResponsiveStorage) {
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const appearance = createColorMode(storage, system);
  const syncSystem = () => {
    if (appearance.mode.value === "system") appearance.setMode("system");
  };

  appearance.setMode(appearance.mode.value);
  app.provide(modeKey, appearance);
  system.addEventListener("change", syncSystem);
  app.onUnmount(() => {
    system.removeEventListener("change", syncSystem);
    document.documentElement.classList.remove("dark");
  });
}

export function useColorMode() {
  return inject(modeKey)!;
}

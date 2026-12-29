import {
  computed,
  inject,
  onBeforeUnmount,
  provide,
  watchEffect,
  type InjectionKey,
  type Ref
} from "vue";
import { useStorage } from "@vueuse/core";
import {
  accentInk,
  displayDefaults,
  neutralAccent,
  normalizeDisplay,
  type Language,
  type DisplayMode
} from "./display";

interface Controls {
  mode: Readonly<Ref<DisplayMode>>;
  locale: Readonly<Ref<Language>>;
  setMode: (mode: DisplayMode) => void;
  setLocale: (lang: Language) => void;
  railOnly: Ref<boolean>;
  rightHidden: Ref<boolean>;
  search: () => void;
  toggleNav: () => void;
  togglePanel: () => void;
  toggleTheme: () => void;
  clearHistory: () => void;
  historyCount: Readonly<Ref<number>>;
  notify: (message: string) => void;
}
export interface DisplayConfig {
  mode: DisplayMode;
  locale: Language;
  showLogo: boolean;
  sidebar: boolean;
}
const displayKey: InjectionKey<ReturnType<typeof provideDisplay>> = Symbol("workspaceDisplay");

export function provideDisplay(scope: string, config: DisplayConfig, controls: Controls) {
  const defaults = displayDefaults(config.showLogo);
  const options = useStorage(scope + ":display", { ...defaults }, localStorage, {
    serializer: {
      read(raw) {
        try {
          return normalizeDisplay(JSON.parse(raw), defaults);
        } catch {
          return { ...defaults };
        }
      },
      write: value => JSON.stringify(value)
    }
  });
  function reset() {
    options.value = displayDefaults(config.showLogo);
    controls.railOnly.value = !config.sidebar;
    controls.rightHidden.value = false;
    controls.setMode(config.mode);
    controls.setLocale(config.locale);
  }
  const root = document.documentElement;
  const vars = ["--ws-accent", "--ws-ink-light", "--ws-ink-dark", "--ws-page-width"];
  watchEffect(() => {
    const { accent, width, contrast, reduceMotion } = options.value;
    root.style.setProperty("--ws-accent", accent);
    root.style.setProperty("--ws-ink-light", accentInk(accent, false));
    root.style.setProperty("--ws-ink-dark", accentInk(accent, true));
    root.style.setProperty("--ws-page-width", width ? width + "px" : "none");
    root.classList.toggle("ws-colored", accent !== neutralAccent.color);
    root.classList.toggle("ws-contrast", contrast);
    root.classList.toggle("ws-reduce", reduceMotion);
  });
  onBeforeUnmount(() => {
    vars.forEach(name => root.style.removeProperty(name));
    root.classList.remove("ws-colored", "ws-contrast", "ws-reduce");
  });
  const en = computed(() => controls.locale.value === "en");
  const text = (zh: string, english: string) => (en.value ? english : zh);
  const api = { options, reset, ...controls, en, text };
  provide(displayKey, api);
  return api;
}
export function useDisplay() {
  return inject(displayKey)!;
}
export function useTableDensity() {
  const display = inject(displayKey, null);
  return computed(() => display?.options.value.density ?? "default");
}

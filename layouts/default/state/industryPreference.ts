import { computed, inject, ref, type App, type InjectionKey } from "vue";
import {
  installPalette,
  isIndustry,
  parseChoice,
  normalizeHex,
  resolvePalette,
  type ThemeChoice
} from "./industry.ts";

function createPreference(
  app: App,
  config: PlatformConfigs,
  namespace: string
) {
  const key = namespace + "industry";
  const override = ref(parseChoice(localStorage.getItem(key)));
  const project = isIndustry(config.Industry) ? config.Industry : "enterprise";
  const current = computed(
    () => override.value ?? normalizeHex(config.EpThemeColor) ?? project
  );
  const palette = computed(() => resolvePalette(config, override.value));
  const apply = installPalette(app, config, override.value);

  // 上一次选择只保留在当前应用实例中，关闭抽屉后仍可回退。
  const previous = ref<{ choice?: ThemeChoice }>();
  const canUndo = computed(() => previous.value !== undefined);

  function commit(value?: ThemeChoice) {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    override.value = value;
    apply(value);
  }

  function select(value?: ThemeChoice) {
    if (override.value === value) return;
    const choice = override.value;
    commit(value);
    previous.value = { choice };
  }

  function undo() {
    if (!previous.value) return;
    commit(previous.value.choice);
    previous.value = undefined;
  }

  function reset() {
    commit();
    previous.value = undefined;
  }

  return { current, override, palette, select, canUndo, undo, reset };
}

const preferenceKey: InjectionKey<ReturnType<typeof createPreference>> =
  Symbol("industryPreference");

export function installIndustryPreference(
  app: App,
  config: PlatformConfigs,
  namespace: string
) {
  app.provide(preferenceKey, createPreference(app, config, namespace));
}

export function useIndustryPreference() {
  return inject(preferenceKey)!;
}

import type { InjectionKey } from "vue";

export const menuIconKey: InjectionKey<ReadonlyMap<string, string>> =
  Symbol("menuIcons");

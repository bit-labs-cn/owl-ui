import type { Extension, ExtensionSlot } from "../../core/subsystem/types";

export type ExtensionOverrides = Record<
  string,
  {
    hidden?: boolean;
    order?: number;
    load?: Extension["load"];
  }
>;

export function selectExtensions(
  items: Extension[],
  slot: ExtensionSlot,
  policy: ExtensionOverrides,
  permitted: (permission: string) => boolean
) {
  return items
    .filter(item => item.slot === slot && !policy[item.key]?.hidden)
    .filter(item => !item.permission || permitted(item.permission))
    .map(item => {
      const override = policy[item.key];
      return {
        ...item,
        order: override?.order ?? item.order ?? 0,
        load: override?.load ?? item.load
      };
    })
    .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key));
}

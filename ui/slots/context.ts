import type { InjectionKey } from "vue";
import type { Extension } from "../../core/subsystem/types";
import type { ExtensionOverrides } from "./extensions";

export const extensionKey: InjectionKey<{
  items: Extension[];
  policy: ExtensionOverrides;
}> = Symbol("owl.extensions");

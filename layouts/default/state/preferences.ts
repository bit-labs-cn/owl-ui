import type { App } from "vue";
import Storage from "responsive-storage";
import { routerArrays } from "../../../ui/navigation/types";
import { platformConfig } from "../../../core/config";
import { installIndustryPreference } from "./industryPreference";
import { installColorMode } from "./colorMode";
import { layoutPreferences } from "./layoutPreferences";

export function defaultControls(config: PlatformConfigs) {
  return {
    grey: config.Grey ?? false,
    weak: config.Weak ?? false,
    hideTabs: config.HideTabs ?? false,
    hideFooter: config.HideFooter ?? true,
    showLogo: config.ShowLogo ?? true,
    showModel: config.ShowModel ?? "smart",
    multiTagsCache: config.MultiTagsCache ?? false,
    stretch: config.Stretch ?? false
  };
}

export function injectResponsiveStorage(app: App, config: PlatformConfigs) {
  const nameSpace = platformConfig.storageNamespace();
  const memory = {
    locale: Storage.getData("locale", nameSpace) ?? {
      locale: config.Locale ?? "zh"
    },
    layout: layoutPreferences(config, Storage.getData("layout", nameSpace)),
    configure:
      Storage.getData("configure", nameSpace) ?? defaultControls(config),
    ...(config.MultiTagsCache && {
      tags: Storage.getData("tags", nameSpace) ?? routerArrays
    })
  };
  app.use(Storage, { nameSpace, memory });
  installColorMode(app, app.config.globalProperties.$storage);
  installIndustryPreference(app, config, nameSpace);
}

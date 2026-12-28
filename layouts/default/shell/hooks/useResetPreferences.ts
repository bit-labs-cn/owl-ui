import { useGlobal } from "@pureadmin/utils";
import { removeToken } from "../../../../core/auth/token";
import { router, resetRouter } from "../../../../src/app/router";
import { useMultiTagsStoreHook } from "../../../../ui/navigation/tabs";
import { routerArrays } from "../../../../ui/navigation/types";
import { useAppStoreHook } from "../../state/app";
import { defaultControls } from "../../state/preferences";
import { layoutPreferences } from "../../state/layoutPreferences";
import { useIndustryPreference } from "../../state/industryPreference";
import { useColorMode } from "../../state/colorMode";

export function useResetPreferences() {
  const { $storage, $config } = useGlobal<GlobalPropertiesApi>();
  const industry = useIndustryPreference();
  const { setMode } = useColorMode();

  return () => {
    const layout = layoutPreferences($config);
    const controls = defaultControls($config);
    $storage.layout = layout;
    $storage.configure = controls;
    $storage.locale = { locale: $config.Locale ?? "zh" };
    industry.reset();
    setMode(layout.overallStyle);
    useAppStoreHook().setLayout(layout.layout);
    document.documentElement.classList.toggle("html-grey", controls.grey);
    document.documentElement.classList.toggle("html-weakness", controls.weak);

    const tabs = useMultiTagsStoreHook();
    tabs.multiTagsCacheChange(controls.multiTagsCache);
    tabs.handleTags("equal", [...routerArrays]);
    removeToken();
    resetRouter();
    return router.push("/login");
  };
}

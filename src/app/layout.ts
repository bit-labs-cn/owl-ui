import {
  defineLayout,
  uiKitRegistry,
  type OwlLayout
} from "../../ui/contracts/layout";

export function registerLayout(
  layout: OwlLayout,
  views?: Partial<Omit<OwlLayout["views"], "login">>
) {
  const selected = defineLayout({
    ...layout,
    views: { ...layout.views, ...views, login: layout.views.login }
  });
  uiKitRegistry.register(selected);
  return selected;
}

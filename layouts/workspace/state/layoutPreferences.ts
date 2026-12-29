export type ColorMode = ResponsiveStorage["layout"]["overallStyle"];

/** 只恢复当前布局实际使用的字段，历史配色不参与初始化。 */
export function layoutPreferences(
  config: PlatformConfigs,
  saved?: Partial<ResponsiveStorage["layout"]>
) {
  const preference = saved?.overallStyle ?? config.OverallStyle;
  const dark = saved?.darkMode ?? config.DarkMode ?? false;
  const overallStyle: ColorMode =
    preference === "system" || preference === "dark" || preference === "light"
      ? preference
      : dark ? "dark" : "light";

  return {
    layout: "mix",
    sidebarStatus: saved?.sidebarStatus ?? config.SidebarStatus ?? true,
    overallStyle,
    darkMode: overallStyle === "system" ? dark : overallStyle === "dark"
  };
}

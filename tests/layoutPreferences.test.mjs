import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutPreferences } from "../layouts/default/state/layoutPreferences.ts";

test("恢复导航和明暗设置时，只保留当前布局使用的字段", () => {
  const saved = {
    layout: "horizontal",
    sidebarStatus: false,
    overallStyle: "dark",
    darkMode: true,
    theme: "cyan",
    themeColor: "cyan",
    epThemeColor: "#0891b2"
  };
  assert.deepEqual(layoutPreferences({ EpThemeColor: "#0969da" }, saved), {
    layout: "mix",
    sidebarStatus: false,
    overallStyle: "dark",
    darkMode: true
  });
});

test("跟随系统的偏好和固定主色独立", () => {
  const config = { Layout: "mix", OverallStyle: "system" };
  const prefs = layoutPreferences(config);
  assert.equal(prefs.overallStyle, "system");
  assert.equal(prefs.layout, "mix");
  assert.deepEqual(layoutPreferences({ ...config, EpThemeColor: "#456789" }), prefs);
});

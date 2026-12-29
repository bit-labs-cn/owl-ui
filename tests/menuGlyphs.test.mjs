import assert from "node:assert/strict";
import { test } from "node:test";
import { h } from "vue";
import { renderToString } from "vue/server-renderer";
import { resolveMenuGlyph } from "../layouts/default/shell/hooks/menuGlyphs.ts";

test("按完整路径区分业务图标，重复渲染复用同一组件", async () => {
  const icons = new Map([["/unit", "office"], ["/project", "project-board"]]);
  const office = resolveMenuGlyph(icons, "/unit");
  const project = resolveMenuGlyph(icons, "/project");
  assert.equal(office, resolveMenuGlyph(icons, "/unit"));
  const svg = await renderToString(h(office));
  assert.match(svg, /^<svg .*aria-hidden="true"/);
  assert.match(svg, /stroke="currentColor"/);
  assert.notEqual(svg, await renderToString(h(project)));
});

test("缺少配置和未知用途均允许布局使用原菜单图标", () => {
  const icons = new Map([["/root", "elevator"], ["/other", "unregistered"]]);
  assert.equal(resolveMenuGlyph(null, "/root"), undefined);
  assert.equal(resolveMenuGlyph(icons, "/root/child"), undefined);
  assert.equal(resolveMenuGlyph(icons, "/other"), undefined);
});

import { test } from "node:test";
import { installIndustryPreference } from "../layouts/default/state/industryPreference.ts";
import assert from "node:assert/strict";
import {
  industryPalettes,
  paletteFor,
  colorPalette,
  parseChoice,
  installPalette
} from "../layouts/default/state/industry.ts";

function luminance(hex) {
  const channels = hex
    .slice(1)
    .match(/../g)
    .map(pair => {
      const value = parseInt(pair, 16) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

test("七个行业独立配置，未指定或无效的行业使用企业服务方案", () => {
  const palettes = Object.values(industryPalettes);
  assert.equal(palettes.length, 7);
  assert.equal(new Set(palettes.map(p => p.primary)).size, 7);
  for (const name of [undefined, "", "unknown", "constructor", "__proto__"]) {
    assert.equal(paletteFor(name), industryPalettes.enterprise);
  }
});

for (const [industry, palette] of Object.entries(industryPalettes)) {
  test(palette.name + "的主要操作、链接和状态文字保持足够对比度", () => {
    assert.equal(paletteFor(industry), palette);
    assert.ok(contrast(palette.primary, "#FFFFFF") >= 4.5);
    for (const surface of [
      "#FFFFFF",
      palette.heading,
      palette.highlight,
      palette.canvas
    ]) {
      for (const ink of [
        palette.link,
        "#13754C",
        "#95540B",
        "#B73540",
        "#56616F"
      ]) {
        assert.ok(contrast(ink, surface) >= 4.5, ink + " on " + surface);
      }
    }
    assert.ok(contrast(palette.night, "#1A1F2B") >= 4.5);
  });
}

test("切换行业时覆盖项目主色，跟随项目和卸载时分别恢复原值", () => {
  const values = new Map([["--owl-solid", "existing"]]);
  const style = {
    getPropertyValue: name => values.get(name) ?? "",
    setProperty: (name, value) => values.set(name, value),
    removeProperty: name => values.delete(name)
  };
  globalThis.document = { documentElement: { style } };
  try {
    let dispose;
    const apply = installPalette(
      {
        onUnmount(fn) {
          dispose = fn;
        }
      },
      { Industry: "water", EpThemeColor: "#005577" }
    );
    assert.equal(values.get("--owl-solid"), "#005577");
    for (const [key, palette] of Object.entries(industryPalettes)) {
      apply(key);
      assert.equal(values.get("--owl-solid"), palette.primary);
      assert.equal(values.get("--owl-brand"), palette.accent);
      assert.equal(values.get("--owl-heading-light"), palette.heading);
      assert.equal(values.get("--owl-night"), palette.night);
    }
    apply();
    assert.equal(values.get("--owl-brand"), "#005577");
    assert.equal(values.get("--owl-solid"), "#005577");
    assert.equal(values.get("--owl-link-light"), industryPalettes.water.link);
    dispose();
    assert.deepEqual([...values.entries()], [["--owl-solid", "existing"]]);
  } finally {
    delete globalThis.document;
  }
});

test("自定义主色保留原值并保障浅色按钮、文字和深色链接的可读性", () => {
  for (const input of [
    "#ffffff",
    "#000000",
    "#fff300",
    "#F55CA3",
    "#71dce0",
    "#eb7740"
  ]) {
    const choice = parseChoice(input);
    const palette = colorPalette(choice);
    assert.equal(palette.accent, input.toUpperCase());
    assert.ok(contrast(palette.primary, "#FFFFFF") >= 4.5);
    assert.ok(contrast(palette.link, palette.highlight) >= 4.5);
    assert.ok(contrast(palette.night, "#1A1F2B") >= 6.5);
  }
});

test("只接受已登记的行业或带井号的六位十六进制存储值", () => {
  for (const input of [
    null,
    undefined,
    "#555",
    "abcdef",
    "red",
    "#00GG00",
    "#12345678",
    "__proto__"
  ]) {
    assert.equal(parseChoice(input), undefined);
  }
  assert.equal(parseChoice("enterprise"), "enterprise");
  assert.equal(parseChoice("#aBc123"), "#ABC123");
});

test("配色预设、自定义、撤销和重置不串项目，重载仅恢复已应用的值", () => {
  const storage = new Map([
    ["admin.industry", "water"],
    ["lift.industry", "invalid"]
  ]);
  const css = new Map();
  const style = {
    getPropertyValue: key => css.get(key) ?? "",
    setProperty: (key, value) => css.set(key, value),
    removeProperty: key => css.delete(key)
  };
  const callbacks = [];
  globalThis.document = { documentElement: { style } };
  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  function mount() {
    let model;
    installIndustryPreference(
      {
        onUnmount: callback => callbacks.push(callback),
        provide: (_, value) => {
          model = value;
        }
      },
      { Industry: "industrial" },
      "lift."
    );
    return model;
  }
  try {
    let model = mount();
    assert.equal(model.current.value, "industrial");
    model.select("healthcare");
    model.select("healthcare");
    model.undo();
    assert.equal(model.current.value, "industrial");
    assert.equal(storage.has("lift.industry"), false);
    model.select("#5F0FA2");
    assert.equal(css.get("--owl-brand"), "#5F0FA2");
    callbacks.pop()();
    model = mount();
    assert.equal(model.canUndo.value, false);
    assert.equal(model.current.value, "#5F0FA2");
    model.select();
    assert.equal(storage.has("lift.industry"), false);
    model.undo();
    assert.equal(storage.get("lift.industry"), "#5F0FA2");
    model.reset();
    assert.equal(model.canUndo.value, false);
    assert.deepEqual([...storage], [["admin.industry", "water"]]);
  } finally {
    for (const dispose of callbacks) dispose();
    delete globalThis.document;
    delete globalThis.localStorage;
  }
});

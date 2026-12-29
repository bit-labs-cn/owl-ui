import test from "node:test";
import assert from "node:assert/strict";
import {
  accentInk,
  swatchInk,
  accents,
  neutralAccent,
  normalizeDisplay,
  displayDefaults
} from "../layouts/workspace/state/display.ts";

test("工作台仅恢复有效显示选项，缺失项服从项目默认值", () => {
  const defaults = displayDefaults(false);
  assert.deepEqual(normalizeDisplay(null, defaults), defaults);
  const saved = normalizeDisplay(
    {
      accent: "#7312AA",
      density: "small",
      width: 1280,
      hour12: true,
      recordVisits: false,
      reduceMotion: true,
      contrast: true,
      unknownKey: 12
    },
    defaults
  );
  assert.deepEqual(saved, {
    ...defaults,
    accent: "#7312aa",
    density: "small",
    width: 1280,
    hour12: true,
    recordVisits: false,
    reduceMotion: true,
    contrast: true
  });
  assert.deepEqual(
    normalizeDisplay(
      {
        accent: "red;",
        density: "normal",
        width: 100,
        hour12: "no",
        showLogo: 1
      },
      defaults
    ),
    defaults
  );
  assert.equal(defaults.showLogo, false);
  assert.equal(defaults.recordVisits, true);
});

test("灰白是首次使用和恢复默认时的配色，已保存的彩色选择继续生效", () => {
  assert.equal(neutralAccent.zh, "灰白");
  const defaults = displayDefaults();
  assert.equal(defaults.accent, neutralAccent.color);
  assert.equal(normalizeDisplay({ density: "large" }, defaults).accent, neutralAccent.color);
  assert.equal(normalizeDisplay({ accent: "#4269ea" }, defaults).accent, "#4269ea");
  assert.equal(new Set(accents.map(c => c.color)).size, 8);
});

test("极亮和极暗的自选色在两种背景下均能形成可读的对比度", () => {
  function luminance(hex) {
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map(c => parseInt(c, 16) / 255)
      .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  }
  for (const color of ["#ffffff", "#000000", "#ffff00", "#343434", ...accents.map(v => v.color)]) {
    const light = luminance(accentInk(color, false));
    const dark = luminance(accentInk(color, true));
    assert.ok(1.05 / (light + 0.05) >= 4.5, color);
    assert.ok((dark + 0.05) / (luminance("#191a1e") + 0.05) >= 4.5, color);
    const sample = luminance(color);
    const mark = luminance(swatchInk(color));
    assert.ok((Math.max(sample, mark) + 0.05) / (Math.min(sample, mark) + 0.05) >= 4.5, color);
  }
});

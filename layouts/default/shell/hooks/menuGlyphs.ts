import { h, type FunctionalComponent } from "vue";

// 在 24 单位画布上分别描绘轮廓和识别细节。搜索高亮时两层都跟随文字颜色。
function glyph(outline: string, detail: string): FunctionalComponent {
  return () =>
    h("svg", {
      class: "owl-menu-glyph",
      viewBox: "0 0 24 24",
      width: "1em",
      height: "1em",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 1.8,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false"
    }, [
      h("path", { d: outline, fill: "currentColor", "fill-opacity": 0.055 }),
      h("path", { d: detail, stroke: "var(--owl-menu-detail, currentColor)", "stroke-width": 2 })
    ]);
}

const panel = "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z";
const folder = "M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z";

const menuGlyphs = new Map([
  ["login-log", glyph(
    "M9 6V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-1",
    "M3 12h12m-4-4 4 4-4 4"
  )],
  ["operation-log", glyph(
    "M6 3h8l6 6v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM14 3v5a1 1 0 0 0 1 1h5",
    "M8 9h2m-2 4h8m-8 4h5"
  )],
  ["elevator", glyph(panel, "M8.5 16V8L6 10.5M8.5 8l2.5 2.5M15.5 8v8L13 13.5M15.5 16l2.5-2.5")],
  ["overview", glyph(
    "M3 5a2 2 0 0 1 2-2h5v10H3ZM3 17h7v4H5a2 2 0 0 1-2-2ZM14 11h7v8a2 2 0 0 1-2 2h-5Z",
    "M14 3h5a2 2 0 0 1 2 2v2h-7Z"
  )],
  ["book", glyph("M12 6Q8 3 2.5 4.5v14Q8 17 12 20q4-3 9.5-1.5v-14Q16 3 12 6Z", "M12 6v14")],
  ["standards", glyph(
    "M18 3H7a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h12V4a1 1 0 0 0-1-1ZM4 18a3 3 0 0 0 3 3h12M17 15v6",
    "m8.5 9 2 2 4-4"
  )],
  ["shield-check", glyph(
    "M12 2.5c3 2 6 3 8 3v6q0 6.5-8 10-8-3.5-8-10v-6c2 0 5-1 8-3Z",
    "m8.5 11.5 2.5 2.5 4.5-5"
  )],
  ["folders", glyph(folder, "M7 11h10M7 15h6")],
  ["office", glyph(
    "M2 21h20M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M15 9h4a1.5 1.5 0 0 1 1.5 1.5V21M8 21v-4h3v4",
    "M8 7h.2M11.5 7h.2M8 11.5h.2M11.5 11.5h.2"
  )],
  ["project-board", glyph(panel, "M8 8v7M12 8v3M16 8v9")],
  ["contract", glyph(
    "M12 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v4M8 7h5M8 11h3",
    "m13 16 6-6 2.5 2.5-6 6-3.5 1Z"
  )],
  ["elevator-doors", glyph(
    "M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16ZM7 21V10h10v11M12 10v11",
    "M10 6.5h4"
  )],
  ["briefcase", glyph(
    "M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
    "M3 12q9 3 18 0M12 14v2"
  )],
  ["calendar-check", glyph(
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4",
    "m9 15 2 2 4-4"
  )],
  ["checklist", glyph(
    "M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6l1 4H8Z",
    "m8 14 2.5 2.5L16 11"
  )],
  ["gauge", glyph(
    "M3.8 19a10 10 0 1 1 16.4 0ZM12 5v2M5 9l1.5 1M19 9l-1.5 1",
    "m12 15 3-5M11 15a1 1 0 1 0 2 0 1 1 0 1 0-2 0"
  )],
  ["signature", glyph(
    "M3 18C6 14 13 2 8 3 4 4 2 20 9 15l3-3c0 6 3 3 5 1l4 1",
    "M3 21h18"
  )],
  ["badge", glyph(
    "M5 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0ZM8 16l-1 6 5-2.5 5 2.5-1-6",
    "m9.5 10 1.7 1.7 3.5-3.5"
  )],
  ["warning", glyph("M10.3 4.5a2 2 0 0 1 3.4 0l8 13.5a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z", "M12 9v4m0 4h.01")],
  ["wrench", glyph(
    "M21 7a6 6 0 0 1-7.5 7.5l-6 6a3 3 0 0 1-4-4l6-6A6 6 0 0 1 17 3l-4 4 4 4Z",
    "m6 18 .5-.5"
  )],
  ["life-buoy", glyph(
    "M2.5 12a9.5 9.5 0 1 1 19 0 9.5 9.5 0 1 1-19 0ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z",
    "m5.3 5.3 3.9 3.9m5.6 5.6 3.9 3.9m0-13.4-3.9 3.9m-5.6 5.6-3.9 3.9"
  )],
  ["bell", glyph(
    "M12 3a7 7 0 0 1 7 7v2l2 4a1 1 0 0 1-1 1.5H4A1 1 0 0 1 3 16l2-4v-2a7 7 0 0 1 7-7Z",
    "M10 20.5q2 2 4 0M12 7v3m0 3h.01"
  )],
  ["archive", glyph("M3 4h18v5H3ZM5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9", "M10 13h4")]
]);

export function resolveMenuGlyph(icons: ReadonlyMap<string, string> | null, path?: string) {
  const name = path && icons?.get(path);
  return name ? menuGlyphs.get(name) : undefined;
}

import type { App } from "vue";

export type HexColor = `#${string}`;
export interface Palette {
  name: string;
  /** 原始主色用于选色和指示线。实底、文字和深色模式分别保证对比度。 */
  accent: HexColor;
  primary: string;
  link: HexColor;
  canvas: HexColor;
  heading: HexColor;
  highlight: HexColor;
  night: HexColor;
}

export function normalizeHex(value: unknown): HexColor | undefined {
  if (typeof value !== "string") return;
  const hex = value.trim().replace(/^#/, "");
  if (!/^[a-f0-9]{6}$/i.test(hex)) return;
  return `#${hex.toUpperCase()}`;
}

function channels(color: HexColor) {
  return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
}

function mix(start: HexColor, end: HexColor, amount: number): HexColor {
  const target = channels(end);
  const rgb = channels(start).map((v, i) =>
    Math.round(v + (target[i] - v) * amount)
      .toString(16)
      .padStart(2, "0")
  );
  return `#${rgb.join("").toUpperCase()}`;
}

function luminance(color: HexColor) {
  const [r, g, b] = channels(color).map(channel => {
    const v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// 只在前景与背景过于接近时调整，保留用户选定的色相。
function readable(color: HexColor, bg: HexColor, ratio: number): HexColor {
  const base = luminance(bg);
  const toward = base > 0.5 ? "#000000" : "#FFFFFF";
  for (let step = 0; step < 100; step++) {
    const candidate = mix(color, toward, step / 100);
    const lum = luminance(candidate);
    if ((Math.max(base, lum) + 0.05) / (Math.min(base, lum) + 0.05) >= ratio)
      return candidate;
  }
  return toward;
}

export function colorPalette(
  accent: HexColor,
  name = "自定义",
  button?: HexColor
): Palette {
  const highlight = mix(
    "#FFFFFF",
    luminance(accent) > 0.84 ? readable(accent, "#FFFFFF", 3) : accent,
    0.085
  );
  return {
    name,
    accent,
    primary: button ?? readable(accent, "#FFFFFF", 4.55),
    link: readable(button ?? accent, highlight, 4.65),
    canvas: mix("#F6F8FB", accent, 0.012),
    heading: mix("#F6F8FC", accent, 0.025),
    highlight,
    night: readable(mix(accent, "#FFFFFF", 0.32), "#1A1F2B", 6.5)
  };
}

// 行业键用于宿主配置。用户按色相选择，预览和页面共享同一套配色。
export const industryPalettes = {
  enterprise: colorPalette("#409EFF", "晴空蓝", "#146CE1"),
  technology: colorPalette("#885CF6", "鸢尾紫", "#794AE3"),
  water: colorPalette("#06B1C3", "湖水青", "#007E91"),
  healthcare: colorPalette("#19B77B", "松叶绿", "#008154"),
  finance: colorPalette("#DCA022", "琥珀金", "#9D6505"),
  transport: colorPalette("#F57039", "日落橙", "#CA490E"),
  industrial: colorPalette("#52637B", "石墨灰")
};

export type Industry = keyof typeof industryPalettes;
export type ThemeChoice = Industry | HexColor;

export function isIndustry(value: unknown): value is Industry {
  return typeof value === "string" && Object.hasOwn(industryPalettes, value);
}

export function parseChoice(value: unknown): ThemeChoice | undefined {
  if (isIndustry(value)) return value;
  if (typeof value === "string" && value.startsWith("#"))
    return normalizeHex(value);
}

export function paletteFor(industry?: string): Palette {
  return industryPalettes[isIndustry(industry) ? industry : "enterprise"];
}

export function resolvePalette(config: PlatformConfigs, choice?: ThemeChoice) {
  if (choice)
    return isIndustry(choice) ? industryPalettes[choice] : colorPalette(choice);
  const palette = paletteFor(config.Industry);
  const projectColor = config.EpThemeColor;
  if (!projectColor) return palette;
  return {
    ...palette,
    primary: projectColor,
    accent: normalizeHex(projectColor) ?? palette.accent
  };
}

function variables(config: PlatformConfigs, choice?: ThemeChoice) {
  const palette = resolvePalette(config, choice);
  return {
    "--owl-solid": palette.primary,
    "--owl-brand": palette.accent,
    "--owl-link-light": palette.link,
    "--owl-detail": palette.accent,
    "--owl-canvas-light": palette.canvas,
    "--owl-heading-light": palette.heading,
    "--owl-highlight-light": palette.highlight,
    "--owl-night": palette.night
  };
}

/** 页面、传送到 body 的弹层共用同一组变量，卸载时还原宿主。 */
export function installPalette(
  app: App,
  config: PlatformConfigs,
  initial?: ThemeChoice
) {
  const style = document.documentElement.style;
  const previous = Object.keys(variables(config)).map(key => [
    key,
    style.getPropertyValue(key)
  ]);
  function apply(choice?: ThemeChoice) {
    for (const [key, value] of Object.entries(variables(config, choice))) {
      style.setProperty(key, value);
    }
  }
  apply(initial);
  app.onUnmount(() => {
    for (const [key, value] of previous) {
      if (value) style.setProperty(key, value);
      else style.removeProperty(key);
    }
  });
  return apply;
}

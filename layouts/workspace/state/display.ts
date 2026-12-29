export type Density = "small" | "default" | "large";
export type Language = "zh" | "en";
export type DisplayMode = "light" | "dark" | "system";

export const neutralAccent = { zh: "灰白", en: "Gray & white", color: "#45464d" };

export const accents = [
  neutralAccent,
  { zh: "湖蓝", en: "Blue", color: "#4269ea" },
  { zh: "靛紫", en: "Indigo", color: "#7350d8" },
  { zh: "莓红", en: "Berry", color: "#db427d" },
  { zh: "珊瑚", en: "Coral", color: "#e45c47" },
  { zh: "琥珀", en: "Amber", color: "#d17b14" },
  { zh: "松绿", en: "Green", color: "#169865" },
  { zh: "青碧", en: "Teal", color: "#07899b" }
];

export interface DisplayOptions {
  accent: string;
  width: number;
  density: Density;
  showLogo: boolean;
  hour12: boolean;
  contrast: boolean;
  reduceMotion: boolean;
  recordVisits: boolean;
}

export function displayDefaults(showLogo = true): DisplayOptions {
  return {
    accent: neutralAccent.color,
    width: 0,
    density: "default",
    showLogo,
    hour12: false,
    contrast: false,
    reduceMotion: false,
    recordVisits: true
  };
}

export function normalizeDisplay(value: unknown, defaults: DisplayOptions) {
  const settings = { ...defaults };
  if (!value || typeof value !== "object") return settings;
  const input = value as Partial<DisplayOptions>;
  if (typeof input.accent === "string" && /^#[a-f0-9]{6}$/i.test(input.accent))
    settings.accent = input.accent.toLowerCase();
  if (input.width && [1280, 1440, 1600].includes(input.width)) settings.width = input.width;
  if (input.density && ["large", "default", "small"].includes(input.density))
    settings.density = input.density;
  for (const key of ["showLogo", "hour12", "contrast", "reduceMotion", "recordVisits"] as const) {
    if (typeof input[key] === "boolean") settings[key] = input[key];
  }
  return settings;
}

function channelsOf(hex: string) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
}

function luminance(rgb: number[]) {
  const linear = rgb.map(n => {
    const s = n / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function swatchInk(hex: string) {
  return luminance(channelsOf(hex)) > 0.179 ? "#000000" : "#ffffff";
}

// 自选色可用于装饰。文字和实心按钮按各自底色调整明度。
export function accentInk(hex: string, dark: boolean) {
  const channels = channelsOf(hex);
  const target = dark ? 255 : 0;
  for (let step = 0; step <= 20; step++) {
    const rgb = channels.map(n => Math.round(n + ((target - n) * step) / 20));
    const lum = luminance(rgb);
    if (dark ? lum >= 0.38 : lum <= 0.175)
      return "#" + rgb.map(n => n.toString(16).padStart(2, "0")).join("");
  }
  return dark ? "#ffffff" : "#000000";
}

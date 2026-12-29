import { inject, toRaw, type Component } from "vue";
import { menuIconKey } from "../../../../ui/navigation/menuIcons";
import { useRenderIcon } from "../../components/ReIcon/src/hooks";
import { resolveMenuGlyph } from "./menuGlyphs";

/** 图形只用于展示，不改写路由元数据和搜索历史。 */
export function useMenuIcon() {
  const icons = inject(menuIconKey, null);
  return (path?: string, fallback?: unknown): Component | undefined => {
    const glyph = resolveMenuGlyph(icons, path);
    if (glyph) return glyph;
    return fallback ? useRenderIcon(toRaw(fallback)) : undefined;
  };
}

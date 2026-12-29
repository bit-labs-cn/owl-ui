import type { Component } from "vue";

export const home = "/workspace";
// 以当前主题色为主，保留分组间的颜色差异。
export const colors = [
  "var(--ws-primary)",
  ...["#d88023", "#19976b", "#8555cb", "#db427d", "#08879b"].map(
    color => `color-mix(in oklab, var(--ws-primary) var(--ws-chart-mix, 32%), ${color})`
  )
];

export interface MenuNode {
  path?: string;
  name?: string;
  children?: MenuNode[];
  meta?: {
    title?: string;
    showLink?: boolean;
    icon?: unknown;
    target?: string;
    activePath?: string;
  };
}

export interface Page {
  path: string;
  title: string;
  module: string;
  group: string;
  color: string;
  icon?: Component;
  symbol?: string;
  external?: string;
  newWindow?: boolean;
}
export interface Section {
  key: string;
  title: string;
  pages: Page[];
}
export interface Area {
  key: string;
  title: string;
  sections: Section[];
  icon?: Component;
}
export interface Person {
  name: string;
  username: string;
  avatar?: string;
  tenant: string;
  role: string;
}
export interface Visit {
  path: string;
  time: number;
}

function resolve(parent: string, path = "") {
  if (!path || path.startsWith("/") || /^https?:\/\//.test(path)) return path;
  return parent.replace(/\/$/, "") + "/" + path;
}

/** 只投影已授权菜单。目录保留为分组，深层叶子使用完整路由。 */
export function navigation(
  menus: MenuNode[],
  translate: (title: string) => string,
  icon: (path: string, value: unknown) => Component | undefined
) {
  const result: Area[] = [];
  const seen = new Set<string>();
  const visible = (node: MenuNode) => node.meta?.showLink !== false;
  const title = (node: MenuNode) => translate(node.meta?.title ?? "");
  for (const root of menus.filter(visible)) {
    const key = resolve("", root.path);
    const area: Area = { key, title: title(root), sections: [], icon: icon(key, root.meta?.icon) };
    function walk(node: MenuNode, base: string, section: Section) {
      if (!visible(node)) return;
      const path = resolve(base, node.path);
      if (node.children?.length) {
        node.children.forEach(child => walk(child, path || base, section));
        return;
      }
      if (!path || !title(node) || seen.has(path) || path === "/" || path === home) return;
      seen.add(path);
      const external = [node.name, path].find(value => value && /^https?:\/\//.test(value));
      section.pages.push({
        path,
        title: title(node),
        group: section.title || area.title,
        module: key,
        color: colors[(seen.size - 1) % colors.length],
        external,
        newWindow: node.meta?.target === "_blank",
        icon: icon(path, node.meta?.icon)
      });
    }
    const direct: Section = { key, title: "", pages: [] };
    for (const entry of root.children?.length ? root.children : [root]) {
      if (!visible(entry)) continue;
      if (entry.children?.length) {
        const group = { key: resolve(key, entry.path), title: title(entry), pages: [] };
        walk(entry, key, group);
        if (group.pages.length) area.sections.push(group);
      } else walk(entry, key, direct);
    }
    if (direct.pages.length) area.sections.unshift(direct);
    if (area.sections.length) result.push(area);
  }
  return result;
}

export function recentPages(pages: Page[], visits: Visit[]) {
  const byPath = new Map(pages.map(page => [page.path, page]));
  const results: (Page & { time: number })[] = [];
  for (const visit of visits) {
    const page = byPath.get(visit.path);
    if (!page) continue;
    results.push({ ...page, time: visit.time });
    byPath.delete(visit.path);
  }
  return results;
}

export function matchPages(pages: Page[], query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return pages.filter(page => {
    const text = [page.title, page.group, page.path].join(" ").toLowerCase();
    return terms.every(part => text.includes(part));
  });
}

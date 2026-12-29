<script setup lang="ts">
import { vSlideSelection } from "../../../hooks/slideSelection";
import Arrow from "@iconify-icons/ri/arrow-down-s-line";
import { computed, reactive, watch, type Component } from "vue";
import { posix } from "path-browserify";
import { transformI18n } from "../../../../../../src/app/plugins/i18n";
import { useMenuIcon } from "../../../hooks/useMenuIcon";
import SidebarLinkItem from "./SidebarLinkItem.vue";
import type { menuType } from "../../../../../../ui/navigation/types";

const props = defineProps<{
  menus: menuType[];
  defaultActive: string;
  collapse?: boolean;
  tooltipEffect?: string;
}>();

const menuIcon = useMenuIcon();

interface NavLeaf {
  path: string;
  title: string;
  icon?: Component;
  item: menuType;
}

interface NavGroup {
  key: string;
  title?: string;
  items: NavLeaf[];
}

function joinPath(base: string, child: string) {
  const httpReg = /^http(s?):\/\//;
  if (httpReg.test(child) || httpReg.test(base)) return child || base;
  if (!base) return child;
  return posix.resolve(base, child || "");
}

function collectLeaves(node: any, basePath: string): NavLeaf[] {
  const resolved = joinPath(basePath, node.path || "");
  const children = (node.children ?? []).filter(
    (c: any) => c && c.meta?.showLink !== false
  );
  if (children.length) {
    return children.flatMap((c: any) => collectLeaves(c, resolved));
  }
  if (!resolved || !node.meta?.title) return [];
  return [
    {
      path: resolved,
      title: transformI18n(node.meta.title),
      icon: menuIcon(resolved, node.meta.icon),
      item: { ...node, path: resolved }
    }
  ];
}

/** 顶级叶子归入无标题分组，目录下的子菜单按组展开或收起。 */
const groups = computed<NavGroup[]>(() => {
  const result: NavGroup[] = [];
  let loose: NavLeaf[] = [];

  const flushLoose = () => {
    if (loose.length) {
      result.push({ key: `loose-${result.length}`, items: loose });
      loose = [];
    }
  };

  for (const node of props.menus ?? []) {
    if (!node || node.meta?.showLink === false) continue;
    const children = (node.children ?? []).filter(
      (c: any) => c && c.meta?.showLink !== false
    );
    if (!children.length) {
      const leaves = collectLeaves(node, "");
      loose.push(...leaves);
    } else if (children.length === 1 && !children[0]?.meta?.showParent) {
      const leaves = collectLeaves(children[0], node.path || "");
      loose.push(...leaves);
    } else {
      flushLoose();
      const items = children.flatMap((c: any) =>
        collectLeaves(c, node.path || "")
      );
      if (items.length) {
        result.push({
          key: String(node.path || node.name || result.length),
          title: transformI18n(node.meta?.title || ""),
          items
        });
      }
    }
  }
  flushLoose();
  return result;
});

const folded = reactive(new Set<string>());
function toggleGroup(key: string) {
  if (folded.has(key)) folded.delete(key);
  else folded.add(key);
}
watch(() => props.defaultActive, path => {
  const current = groups.value.find(group => group.items.some(item => item.path === path));
  if (current) folded.delete(current.key);
});

function isActive(path: string) {
  return props.defaultActive === path;
}

</script>

<template>
  <nav
    v-slide-selection="defaultActive"
    class="flat-menu select-none"
    :class="{ 'is-collapse': collapse }"
    aria-label="侧栏导航"
  >
    <div
      v-for="(group, gIdx) in groups"
      :key="group.key"
      class="flat-group"
      :class="{ 'has-title': Boolean(group.title), 'not-first': gIdx > 0 }"
    >
      <button
        v-if="group.title && !collapse"
        class="flat-group-title"
        type="button"
        :aria-expanded="!folded.has(group.key)"
        @click="toggleGroup(group.key)"
      >
        <span>{{ group.title }}</span>
        <IconifyIconOffline :icon="Arrow" />
      </button>
      <div v-else-if="collapse && gIdx > 0" class="flat-group-divider" />

      <Transition name="owl-fold">
        <div
          v-show="collapse || !folded.has(group.key)"
          class="flat-group-body"
          :inert="!collapse && folded.has(group.key)"
        >
          <div class="flat-group-items">
            <SidebarLinkItem
              v-for="leaf in group.items"
              :key="leaf.path"
              :to="leaf.item"
              class="flat-link-wrap"
              :aria-label="leaf.title"
              :aria-current="isActive(leaf.path) ? 'page' : undefined"
            >
              <el-tooltip
                :disabled="!collapse"
                :content="leaf.title"
                placement="right"
                :effect="tooltipEffect === 'dark' ? 'dark' : 'light'"
                :show-after="120"
              >
                <div
                  class="flat-item"
                  :class="{ 'is-active': isActive(leaf.path) }"
                >
                  <span v-if="isActive(leaf.path)" class="owl-selection" aria-hidden="true" />
                  <span v-if="leaf.icon" class="flat-item-icon">
                    <component :is="leaf.icon" />
                  </span>
                  <span v-if="!collapse" class="flat-item-label">{{
                    leaf.title
                  }}</span>
                </div>
              </el-tooltip>
            </SidebarLinkItem>
          </div>
        </div>
      </Transition>
    </div>
  </nav>
</template>

<style scoped lang="scss">
.flat-menu {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  padding: 6px 0 18px;
}

.flat-group {
  position: relative;
  display: flex;
  flex-direction: column;

  &.not-first {
    margin-top: 22px;
  }
}

.flat-group-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 6px 22px 10px;
  background: transparent;
  border: 0;
  font-size: var(--owl-text-base);
  font-weight: 600;
  color: var(--owl-rail-text-strong);
  cursor: pointer;
  span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  svg {
    flex: none;
    width: 17px;
    height: 17px;
    color: var(--owl-rail-text-muted);
    transition: transform var(--owl-motion);
  }
  &[aria-expanded="true"] svg { transform: rotate(180deg); }
  &:hover { color: var(--owl-link); }
}

.flat-group-divider {
  height: 1px;
  width: 24px;
  margin: 0 auto 10px;
  background: var(--owl-line);
}

.flat-group-body {
  display: grid;
  grid-template-rows: 1fr;
  min-width: 0;
}
.owl-fold-enter-active, .owl-fold-leave-active {
  transition: grid-template-rows 220ms cubic-bezier(.2, .75, .25, 1), opacity 160ms ease;
  .flat-group-items { overflow: hidden; }
}
.owl-fold-enter-from, .owl-fold-leave-to {
  grid-template-rows: 0fr;
  opacity: 0;
}
.flat-group-items {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.flat-link-wrap {
  display: block;
  width: 100%;
  text-decoration: none;
}

.flat-item {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: 13px;
  height: 42px;
  margin: 0 12px;
  padding: 0 10px;
  border-radius: var(--owl-radius-full);
  color: var(--owl-rail-text);
  font-size: 14px;
  font-weight: 400;
  cursor: pointer;
  transition:
    background-color var(--owl-motion, 160ms ease),
    color var(--owl-motion, 160ms ease);

  &:not(.is-active):hover {
    background: var(--owl-rail-hover);
    color: var(--owl-rail-text-strong);
    .flat-item-icon { color: var(--owl-link); }
  }

  &.is-active {
    color: var(--owl-link);
    font-weight: 600;
    .flat-item-icon { color: currentColor; }
  }
}

.flat-item-icon {
  --owl-menu-detail: color-mix(in srgb, var(--owl-link) 68%, currentColor);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex: none;
  color: color-mix(in srgb, var(--owl-rail-text) 48%, var(--owl-rail-text-muted));
  transition: color var(--owl-motion, 160ms ease);

  :deep(svg) {
    width: 20px;
    height: 20px;
  }
}

.flat-item-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flat-menu.is-collapse {
  .flat-group.not-first {
    margin-top: 12px;
  }

  .flat-item {
    justify-content: center;
    margin: 0 8px;
    padding: 0;
  }
}

</style>

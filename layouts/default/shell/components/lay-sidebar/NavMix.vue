<script setup lang="ts">
import { computed, toRaw } from "vue";
import { useRouter } from "vue-router";
import Apps from "@iconify-icons/ri/apps-2-line";
import Switch from "@iconify-icons/ri/expand-up-down-line";
import Check from "@iconify-icons/ri/check-line";
import { useNav } from "../../hooks/useNav";
import { useMenuIcon } from "../../hooks/useMenuIcon";
import { useRenderIcon } from "../../../components/ReIcon/src/hooks";
import { transformI18n } from "../../../../../src/app/plugins/i18n";
import { usePermissionStoreHook } from "../../../../../src/app/router/menus";
import LaySidebarExtraIcon from "./components/SidebarExtraIcon.vue";

const props = defineProps<{ activePath: string; collapse: boolean }>();
const router = useRouter();
const { resolvePath } = useNav();
const menuIcon = useMenuIcon();
const modules = computed(() => usePermissionStoreHook().wholeMenus.map(item => ({
  key: item.path,
  glyph: menuIcon(item.path),
  title: transformI18n(item.meta?.title ?? ""),
  icon: toRaw(item.meta?.icon) || Apps,
  extra: item.meta?.extraIcon,
  path: (item.children?.length && resolvePath(item)) || item.redirect || item.path
})));
const active = computed(() =>
  modules.value.find(item => item.key === props.activePath) ?? modules.value[0]
);
</script>

<template>
  <div v-if="active" class="module-switch" :class="{ compact: collapse }">
    <el-dropdown
      trigger="click"
      :placement="collapse ? 'right-start' : 'bottom-start'"
      @command="router.push($event)"
    >
      <button type="button" :aria-label="'切换模块，当前为' + active.title" :title="active.title">
        <component v-if="active.glyph" :is="active.glyph" />
        <IconifyIconOffline v-else :icon="Apps" />
        <span v-if="!collapse">{{ active.title }}</span>
        <IconifyIconOffline v-if="!collapse" :icon="Switch" />
      </button>
      <template #dropdown>
        <el-dropdown-menu class="module-list">
          <el-dropdown-item v-for="item in modules" :key="item.key" :command="item.path">
            <component :is="item.glyph || useRenderIcon(item.icon)" />
            {{ item.title }}
            <LaySidebarExtraIcon :extraIcon="item.extra" />
            <IconifyIconOffline v-if="active.key === item.key" :icon="Check" class="module-check" />
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<style lang="scss" scoped>
.module-switch {
  margin: 4px 12px 12px;
  .no-logo & { margin-top: 14px; }
  &.compact {
    margin-inline: 8px;
    button { padding: 0; justify-content: center; }
  }
  :deep(.el-dropdown), button { width: 100%; }
  button {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    height: 40px;
    color: var(--owl-rail-text-strong);
    background: color-mix(in srgb, var(--owl-surface) 70%, transparent);
    border: 1px solid var(--owl-rail-border);
    border-radius: var(--owl-radius-md);
    font-size: var(--owl-text-base);
    font-weight: 600;
    cursor: pointer;
    &:hover, &[aria-expanded="true"] { background: var(--owl-rail-active-bg); }
    svg { flex: none; width: 18px; height: 18px; color: var(--el-text-color-secondary); }
    :deep(.owl-menu-glyph) { color: var(--owl-link); width: 20px; height: 20px; }
    span {
      flex: 1;
      text-align: left;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}
.module-list {
  min-width: 200px;
  max-height: min(440px, 65dvh);
  overflow: auto;
  :deep(.el-dropdown-menu__item) { min-height: 38px; }
  .module-check { color: var(--owl-link); margin-left: auto; }
}
</style>

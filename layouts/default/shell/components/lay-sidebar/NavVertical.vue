<script setup lang="ts">
import ExtensionSlot from "../../../components/ExtensionSlot.vue";
import { useRoute } from "vue-router";
import { emitter } from "../../../state/events";
import { useNav } from "../../hooks/useNav";
import { platformConfig } from "../../../../../core/config";
import { storageLocal, isAllEmpty } from "@pureadmin/utils";
import {
  findRouteByPath,
  getParentPaths
} from "../../../../../src/app/router/utils";
import { usePermissionStoreHook } from "../../../../../src/app/router/menus";
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";
import NavMix from "./NavMix.vue";
import LaySidebarLogo from "./components/SidebarLogo.vue";
import LaySidebarItem from "./components/SidebarItem.vue";
import SidebarFlatMenu from "./components/SidebarFlatMenu.vue";
import LaySidebarLeftCollapse from "./components/SidebarLeftCollapse.vue";
import AccountMenu from "../lay-navbar/AccountMenu.vue";
import SubAppSwitch from "../lay-navbar/SubAppSwitch.vue";
import LaySearch from "../lay-search/index.vue";
import ExpandUpDown from "@iconify-icons/ri/expand-up-down-line";

const route = useRoute();
const showLogo = ref(
  storageLocal().getItem<StorageConfigs>(
    `${platformConfig.storageNamespace()}configure`
  )?.showLogo ?? true
);

const {
  device,
  pureApp,
  layout,
  isCollapse,
  tooltipEffect,
  username,
  userAvatar,
  menuSelect,
  toggleSideBar
} = useNav();

const subMenuData = ref([]);
const modulePath = ref("");

const menuData = computed(() => {
  return pureApp.layout === "mix" && device.value !== "mobile"
    ? subMenuData.value
    : usePermissionStoreHook().wholeMenus;
});

const loading = computed(() =>
  pureApp.layout === "mix" ? false : menuData.value.length === 0 ? true : false
);

const defaultActive = computed(() =>
  !isAllEmpty(route.meta?.activePath) ? route.meta.activePath : route.path
);

/** 与 SidebarItem 一致：多子项，或子项要求显示父级时，渲染成可展开目录。 */
function rendersAsSubMenu(item: any) {
  const children = item?.children ?? [];
  if (!children.length) return false;
  if (children[0]?.meta?.showParent) return true;
  return children.length > 1;
}

function firstSubMenuPath(menus: any[]) {
  const first = (menus ?? []).find(rendersAsSubMenu);
  return first?.path ? String(first.path) : "";
}

/** 当前页在某个目录下时展开该目录；否则展开第一个目录。 */
const defaultOpeneds = computed(() => {
  const current = String(defaultActive.value || "");
  const parents = current ? getParentPaths(current, menuData.value) : [];
  if (parents.length) return parents;
  const first = firstSubMenuPath(menuData.value);
  return first ? [first] : [];
});

const menuKey = computed(() =>
  (menuData.value ?? []).map((item: any) => item?.path ?? "").join("|")
);

function getSubMenuData() {
  const wholeMenus = usePermissionStoreHook().wholeMenus ?? [];
  const path = defaultActive.value;
  // path的上级路由组成的数组
  const parentPathArr = getParentPaths(path, wholeMenus);
  // 当前路由的父级路由信息
  const parentRoute = findRouteByPath(parentPathArr[0] || path, wholeMenus);
  if (parentRoute) {
    modulePath.value = parentRoute.path;
    subMenuData.value = parentRoute.children ?? [];
    return;
  }
  // 访问 /preferences、/profile 等不在菜单树中的系统页时，保留当前模块的侧栏菜单；
  // 若是直接刷新进入且尚未缓存，则回退到首个有子菜单的顶级模块。
  const fallback =
    wholeMenus.find(item => item.path === modulePath.value) ??
    wholeMenus.find(item => item?.children?.length);
  modulePath.value = fallback?.path ?? "";
  subMenuData.value = fallback?.children ?? [];
}

// 菜单链接与搜索都在导航成功后收起浮层，展开目录时保持可见。
watch(
  () => route.fullPath,
  () => {
    if (device.value === "mobile" && pureApp.sidebar.opened) {
      pureApp.toggleSideBar(false);
    }
  }
);

watch(
  () => [route.path, route.meta?.activePath, usePermissionStoreHook().wholeMenus],
  () => {
    if (route.path.includes("/redirect")) return;
    getSubMenuData();
    menuSelect(route.path);
  }
);

onMounted(() => {
  getSubMenuData();

  emitter.on("logoChange", key => {
    showLogo.value = key;
  });
});

onBeforeUnmount(() => {
  // 解绑`logoChange`公共事件，防止多次触发
  emitter.off("logoChange");
});
</script>

<template>
  <div
    v-loading="loading"
    :class="['sidebar-container', showLogo ? 'has-logo' : 'no-logo']"
  >
    <div v-if="layout === 'vertical'" class="owl-sidebar-heading">
      <LaySidebarLogo v-if="showLogo && !isCollapse" :collapse="false" />
      <LaySidebarLeftCollapse
        v-if="device !== 'mobile'"
        :is-active="pureApp.sidebar.opened"
        @toggleClick="toggleSideBar"
      />
    </div>
    <LaySidebarLogo v-else-if="showLogo" :collapse="isCollapse" />
    <NavMix v-if="layout === 'mix'" :active-path="modulePath" :collapse="isCollapse" />
    <LaySearch v-if="layout === 'vertical'" id="header-search" sidebar />
    <el-scrollbar
      wrap-class="scrollbar-wrapper"
      :class="[device === 'mobile' ? 'mobile' : 'pc']"
    >
      <SidebarFlatMenu
        v-if="pureApp.layout === 'mix' && device !== 'mobile'"
        :menus="menuData"
        :default-active="String(defaultActive)"
        :collapse="isCollapse"
        :tooltip-effect="tooltipEffect"
      />
      <el-menu
        v-else
        :key="menuKey"
        unique-opened
        mode="vertical"
        popper-class="pure-scrollbar"
        class="outer-most select-none"
        :collapse="isCollapse"
        :collapse-transition="false"
        :popper-effect="tooltipEffect"
        :default-active="defaultActive"
        :default-openeds="defaultOpeneds"
      >
        <LaySidebarItem
          v-for="routes in menuData"
          :key="routes.path"
          :item="routes"
          :base-path="routes.path"
          class="outer-most select-none"
        />
      </el-menu>
    </el-scrollbar>
    <ExtensionSlot name="sidebar.footer" />
    <SubAppSwitch v-if="layout === 'vertical'" sidebar />
    <div
      v-if="device === 'mobile'"
      class="sidebar-bottom-bar"
      :class="{ 'is-collapse': isCollapse }"
    >
      <AccountMenu placement="right-end">
        <button
          type="button"
          class="sidebar-account-card select-none"
          :title="username || '个人中心'"
          :aria-label="username || '个人中心'"
        >
          <img :src="userAvatar" alt="" />
          <span v-if="!isCollapse" class="sidebar-account-name">{{
            username || "管理员"
          }}</span>
          <IconifyIconOffline
            v-if="!isCollapse"
            :icon="ExpandUpDown"
            class="sidebar-account-arrow"
          />
        </button>
      </AccountMenu>
    </div>
  </div>
</template>

<style scoped lang="scss">
:deep(.el-loading-mask) {
  opacity: 0.45;
}

.sidebar-bottom-bar {
  flex: none;
  margin-inline: -12px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px;
  background: transparent;
  border-top: 1px solid var(--owl-line);

  &.is-collapse {
    flex-direction: column;
    padding: 8px 6px;
    gap: 4px;
  }
}

.sidebar-account-card {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  height: 42px;
  padding: 0 9px;
  border: 1px solid var(--owl-line);
  border-radius: 11px;
  background: var(--owl-heading);
  color: var(--el-text-color-primary);
  cursor: pointer;
  transition: background-color var(--owl-motion, 160ms ease),
    border-color var(--owl-motion, 160ms ease);

  &:hover {
    background: var(--owl-highlight);
    border-color: color-mix(in srgb, var(--owl-link) 25%, transparent);
  }

  img {
    width: 28px;
    height: 28px;
    flex: none;
    border-radius: 50%;
    object-fit: cover;
  }
}

.sidebar-bottom-bar.is-collapse .sidebar-account-card {
  flex: none;
  width: 38px;
  height: 38px;
  padding: 0;
  justify-content: center;
}

.sidebar-account-name {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-account-arrow {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--el-text-color-secondary);
}

</style>

<script setup lang="ts">
import { computed, watch } from "vue";
import { useGlobal } from "@pureadmin/utils";
import { useI18n } from "vue-i18n";
import { layoutPreferences } from "../state/layoutPreferences";
import type { DisplayConfig } from "../state/useDisplay";
import type { Language } from "../state/display";
import { useRoute, useRouter } from "vue-router";
import { usePermissionStoreHook } from "../../../src/app/router/menus";
import { useMultiTagsStoreHook } from "../../../ui/navigation/tabs";
import { transformI18n } from "../../../src/app/plugins/i18n";
import { useUserStoreHook } from "../../../core/auth/session";
import { platformConfig } from "../../../core/config";
import { siteLogoURL, siteTitle } from "../../../core/config/siteBrand";
import { subAppPortal } from "../../../core/router/subAppPortal";
import { leaveSubApp } from "../../../src/app/router/utils";
import { useColorMode } from "../state/colorMode";
import { useMenuIcon } from "./hooks/useMenuIcon";
import ExtensionSlot from "../components/ExtensionSlot.vue";
import AccountMenu from "./components/lay-navbar/AccountMenu.vue";
import TenantSwitch from "./components/lay-navbar/TenantSwitch.vue";
import Workspace from "./Workspace.vue";
import Icon from "./Icon.vue";
import { home, navigation, type Page } from "./navigation";

const menuIcon = useMenuIcon();
const menus = usePermissionStoreHook();
const user = useUserStoreHook();
const route = useRoute();
const router = useRouter();
const { isDark, toggleTheme, mode, setMode } = useColorMode();
const { locale } = useI18n();
const { $storage } = useGlobal<GlobalPropertiesApi>();
const config = platformConfig.get();
const defaults: DisplayConfig = {
  mode: layoutPreferences(config).overallStyle,
  locale: config.Locale === "en" ? "en" : "zh",
  showLogo: config.ShowLogo ?? true,
  sidebar: config.SidebarStatus ?? true
};
function setLanguage(lang: Language) {
  locale.value = lang;
  $storage.locale = { locale: lang };
}
const areas = computed(() => navigation(menus.wholeMenus, transformI18n, menuIcon));
const viewer = computed(() => ({
  name: user.nickname || user.username || "个人中心",
  username: user.username || "",
  avatar: user.avatar,
  role: user.isSuperAdmin ? "超级管理员" : user.isTenantAdmin ? "租户管理员" : "成员",
  tenant:
    user.tenants?.find(t => t.code === user.currentTenantId)?.name ||
    (user.isSuperAdmin ? "平台全局" : siteTitle())
}));
const scope = computed(
  () =>
    platformConfig.storageNamespace() +
    JSON.stringify([user.username, user.currentTenantId, subAppPortal.current()])
);
const keep = platformConfig.get().KeepAlive;
const tabs = useMultiTagsStoreHook();
watch(
  () => route.fullPath,
  () => {
    if (route.path !== home && route.meta.title && !route.meta.hiddenTag) {
      tabs.handleTags("push", {
        name: route.name,
        path: route.path,
        query: route.query,
        params: route.params,
        meta: route.meta
      });
    }
  },
  { immediate: true }
);

function open(path: string, item?: Page) {
  if (item?.external) return window.open(item.external, "_blank", "noopener,noreferrer");
  if (item?.newWindow)
    return window.open(router.resolve(path).href, "_blank", "noopener,noreferrer");
  return router.push(path);
}
</script>

<template>
  <Workspace
    :key="scope"
    :scope="scope"
    :areas="areas"
    :viewer="viewer"
    :brand="siteTitle()"
    :logo="siteLogoURL()"
    :path="route.path"
    :title="transformI18n(route.meta.title || '')"
    :dark="isDark"
    :mode="mode"
    :locale="locale === 'en' ? 'en' : 'zh'"
    :defaults="defaults"
    @mode="setMode"
    @language="setLanguage"
    @open="open"
    @theme="toggleTheme"
  >
    <template #banner><ExtensionSlot name="global.banner" /></template>
    <template #actions>
      <ExtensionSlot name="header.actions" />
      <TenantSwitch />
    </template>
    <template #account="{ avatar }">
      <AccountMenu placement="right-end">
        <button class="ws-account" :aria-label="viewer.name" :title="viewer.name">
          <img v-if="avatar" :src="avatar" alt="" />
          <span v-else>{{ viewer.name.slice(0, 1) }}</span>
        </button>
      </AccountMenu>
    </template>
    <template #footer>
      <ExtensionSlot name="sidebar.footer" />
      <button v-if="subAppPortal.isEnabled()" class="ws-nav-row" @click="leaveSubApp()">
        <Icon name="grid" />返回门户
      </button>
    </template>
    <ExtensionSlot name="page.before" />
    <router-view v-slot="{ Component, route: page }">
      <keep-alive v-if="keep" :include="menus.cachePageList">
        <component :is="Component" :key="page.fullPath" class="main-content" />
      </keep-alive>
      <component v-else :is="Component" :key="page.fullPath" class="main-content" />
    </router-view>
    <ExtensionSlot name="page.after" />
  </Workspace>
</template>

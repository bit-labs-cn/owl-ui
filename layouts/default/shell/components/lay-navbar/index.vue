<script setup lang="ts">
import { useNav } from "../../hooks/useNav";
import DefaultAvatar from "../../../../../assets/user.jpg";
import AccountMenu from "./AccountMenu.vue";
import SidebarFold from "../lay-sidebar/components/SidebarLeftCollapse.vue";
import HeaderActions from "./HeaderActions.vue";
import SubAppSwitch from "./SubAppSwitch.vue";
import LaySearch from "../lay-search/index.vue";
import LaySidebarTopCollapse from "../lay-sidebar/components/SidebarTopCollapse.vue";

const {
  layout,
  device,
  pureApp,
  username,
  userAvatar,
  toggleSideBar
} = useNav();
</script>

<template>
  <div class="navbar" :class="{ 'owl-toolbar': layout === 'vertical' }">
    <LaySidebarTopCollapse
      v-if="device === 'mobile'"
      class="hamburger-container"
      :is-active="pureApp.sidebar.opened"
      @toggleClick="toggleSideBar"
    />

    <SidebarFold
      v-if="layout === 'mix'"
      class="workspace-fold"
      :is-active="pureApp.sidebar.opened"
      @toggleClick="toggleSideBar"
    />
    <slot />
    <div v-if="layout === 'mix'" class="workspace-actions">
      <LaySearch />
      <SubAppSwitch />
      <HeaderActions />
      <AccountMenu>
        <button type="button" class="workspace-avatar" :title="username" :aria-label="username || '个人中心'">
          <img v-if="userAvatar && userAvatar !== DefaultAvatar" :src="userAvatar" alt="" />
          <span v-else>{{ username?.slice(0, 1) }}</span>
        </button>
      </AccountMenu>
    </div>

    <div v-if="layout === 'vertical'" class="vertical-header-right">
      <HeaderActions />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.navbar {
  width: 100%;
  height: var(--owl-header-height);
  background: var(--owl-surface);

  .hamburger-container {
    float: left;
    height: 100%;
    line-height: var(--owl-header-height);
    cursor: pointer;
  }

  .vertical-header-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
    height: var(--owl-header-height);
    color: var(--el-text-color-regular);
  }

  &.owl-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px 2px;
    background: transparent;
    --owl-header-height: 32px;
    height: 48px;

    .vertical-header-right {
      flex: none;
      margin-left: auto;
      padding: 0 4px;
      border-radius: 8px;
      background: var(--owl-surface);
      box-shadow: var(--owl-edge);
    }
  }
}
</style>

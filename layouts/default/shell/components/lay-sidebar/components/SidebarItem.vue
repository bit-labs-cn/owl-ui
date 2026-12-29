<script setup lang="ts">
import { platformConfig } from "../../../../../../core/config";
import { posix } from "path-browserify";
import { menuType } from "../../../../../../ui/navigation/types";
import { ReText } from "../../../../components/ReText";
import { useNav } from "../../../hooks/useNav";
import { useMenuIcon } from "../../../hooks/useMenuIcon";
import { transformI18n } from "../../../../../../src/app/plugins/i18n";
import SidebarLinkItem from "./SidebarLinkItem.vue";
import SidebarExtraIcon from "./SidebarExtraIcon.vue";
import { useRenderIcon } from "../../../../components/ReIcon/src/hooks";
import {
  type PropType,
  type CSSProperties,
  computed,
  useAttrs
} from "vue";

import ArrowUp from "@iconify-icons/ep/arrow-up-bold";
import EpArrowDown from "@iconify-icons/ep/arrow-down-bold";
import ArrowLeft from "@iconify-icons/ep/arrow-left-bold";
import ArrowRight from "@iconify-icons/ep/arrow-right-bold";

const attrs = useAttrs();
const { layout, isCollapse, tooltipEffect, getDivStyle } = useNav();

const props = defineProps({
  item: {
    type: Object as PropType<menuType>
  },
  isNest: {
    type: Boolean,
    default: false
  },
  basePath: {
    type: String,
    default: ""
  }
});

const getNoDropdownStyle = computed((): CSSProperties => {
  return {
    width: "100%",
    display: "flex",
    alignItems: "center"
  };
});

const getSubMenuIconStyle = computed((): CSSProperties => {
  return {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    margin:
      layout.value !== "horizontal" && isCollapse.value && !props.isNest
        ? "0 auto"
        : "0 9px 0 0"
  };
});

const expandCloseIcon = computed(() => {
  if (!platformConfig.get()?.MenuArrowIconNoTransition) return "";
  return {
    "expand-close-icon": useRenderIcon(EpArrowDown),
    "expand-open-icon": useRenderIcon(ArrowUp),
    "collapse-close-icon": useRenderIcon(ArrowRight),
    "collapse-open-icon": useRenderIcon(ArrowLeft)
  };
});

const onlyOneChild = computed(() => {
  const children = props.item.children ?? [];
  if (!children.length) {
    return { ...props.item, path: "", noShowingChildren: true };
  }
  if (children.length === 1 && !children[0].meta?.showParent) return children[0];
});
const menuIcon = useMenuIcon();
const groupIcon = computed(() => menuIcon(props.basePath, props.item?.meta?.icon));
const leafIcon = computed(() => {
  const child = onlyOneChild.value;
  return child?.path
    ? menuIcon(resolvePath(child.path), child.meta?.icon || props.item?.meta?.icon)
    : groupIcon.value;
});

/**
 * 折叠侧栏的一级项只留图标。弹出层里的子项（isNest）仍显示标题。
 * 不用 parentId === null：后端根节点常是 0 或未赋值，标题会漏在 54px 轨道里，只露出一个字。
 */
const showSubMenuTitle = computed(() => {
  if (layout.value === "horizontal") return true;
  if (!isCollapse.value || props.isNest) return true;
  return !groupIcon.value;
});

function resolvePath(routePath) {
  const httpReg = /^http(s?):\/\//;
  if (httpReg.test(routePath) || httpReg.test(props.basePath)) {
    return routePath || props.basePath;
  } else {
    return posix.resolve(props.basePath, routePath);
  }
}
</script>

<template>
  <SidebarLinkItem
    v-if="
      onlyOneChild &&
      (!onlyOneChild.children || onlyOneChild.noShowingChildren)
    "
    :to="item"
  >
    <el-menu-item
      :index="resolvePath(onlyOneChild.path)"
      :class="{ 'submenu-title-noDropdown': !isNest }"
      :style="getNoDropdownStyle"
      v-bind="attrs"
    >
      <div
        v-if="leafIcon"
        class="sub-menu-icon"
        :style="getSubMenuIconStyle"
      >
        <component :is="leafIcon" />
      </div>
      <el-text
        v-if="
          (!leafIcon &&
            isCollapse &&
            layout === 'vertical' &&
            item?.pathList?.length === 1) ||
          (!leafIcon &&
            isCollapse &&
            layout === 'mix' &&
            item?.pathList?.length === 2)
        "
        truncated
        class="!w-full !pl-4 !text-inherit"
      >
        {{ transformI18n(onlyOneChild.meta.title) }}
      </el-text>

      <template #title>
        <div :style="getDivStyle">
          <ReText
            :tippyProps="{
              offset: [0, -10],
              theme: tooltipEffect
            }"
            class="!w-full !text-inherit"
          >
            {{ transformI18n(onlyOneChild.meta.title) }}
          </ReText>
          <SidebarExtraIcon :extraIcon="onlyOneChild.meta.extraIcon" />
        </div>
      </template>
    </el-menu-item>
  </SidebarLinkItem>
  <el-sub-menu
    v-else
    ref="subMenu"
    teleported
    :index="resolvePath(item.path)"
    v-bind="expandCloseIcon"
  >
    <template #title>
      <div
        v-if="groupIcon"
        :style="getSubMenuIconStyle"
        class="sub-menu-icon"
      >
        <component :is="groupIcon" />
      </div>
      <ReText
        v-if="showSubMenuTitle"
        :tippyProps="{
          offset: [0, -10],
          theme: tooltipEffect
        }"
        :class="{
          '!w-full': true,
          '!text-inherit': true,
          '!pl-4':
            layout !== 'horizontal' &&
            isCollapse &&
            !isNest &&
            !groupIcon
        }"
      >
        {{ transformI18n(item.meta.title) }}
      </ReText>
      <SidebarExtraIcon v-if="!isCollapse" :extraIcon="item.meta.extraIcon" />
    </template>

    <sidebar-item
      v-for="child in item.children"
      :key="child.path"
      :is-nest="true"
      :item="child"
      :base-path="resolvePath(child.path)"
      class="nest-menu"
    />
  </el-sub-menu>
</template>

<script setup lang="ts">
import "animate.css";
import type { setType } from "./types";
import { useI18n } from "vue-i18n";
import { useLayout } from "./hooks/useLayout";
import {
  DEFAULT_HEADER_HEIGHT,
  EXPANDED_HEADER_HEIGHT
} from "../state/constants";
import { useAppStoreHook } from "../state/app";
import { useSettingStoreHook } from "../state/settings";
import { emitter } from "../state/events";
import { useEventListener } from "@vueuse/core";
import { useColorMode } from "../state/colorMode";
import { h, ref, reactive, computed, onMounted, onBeforeUnmount, defineComponent } from "vue";
import {
  useDark,
  useGlobal,
  deviceDetection,
  useResizeObserver
} from "@pureadmin/utils";

import PageHeading from "./components/lay-sidebar/components/SidebarBreadCrumb.vue";
import LayTag from "./components/lay-tag/index.vue";
import LayBanner from "./components/lay-banner/index.vue";
import LayNavbar from "./components/lay-navbar/index.vue";
import LayContent from "./components/lay-content/index.vue";
import SearchModal from "./components/lay-search/components/SearchModal.vue";
import NavVertical from "./components/lay-sidebar/NavVertical.vue";
import BackTopIcon from "../../../assets/svg/back_top.svg?component";

const { t } = useI18n();
const appWrapperRef = ref();
const { isDark, toggleTheme } = useColorMode();
const shortcutsOpen = ref(false);
const searchOpen = ref(false);
const { layout, setLayout } = useLayout();
setLayout("mix");
const headerHeight = computed(() =>
  layout.value === "vertical" ? DEFAULT_HEADER_HEIGHT : EXPANDED_HEADER_HEIGHT
);
const isMobile = deviceDetection();
const pureSetting = useSettingStoreHook();
const { $storage } = useGlobal<GlobalPropertiesApi>();

const set: setType = reactive({
  sidebar: computed(() => {
    return useAppStoreHook().sidebar;
  }),

  device: computed(() => {
    return useAppStoreHook().device;
  }),

  fixedHeader: computed(() => {
    return pureSetting.fixedHeader;
  }),

  classes: computed(() => {
    return {
      hideSidebar: !set.sidebar.opened,
      openSidebar: set.sidebar.opened,
      withoutAnimation: set.sidebar.withoutAnimation,
      mobile: set.device === "mobile"
    };
  }),

  hideTabs: computed(() => {
    return $storage?.configure.hideTabs;
  })
});

function toggle(device: string, bool: boolean) {
  useAppStoreHook().toggleDevice(device);
  useAppStoreHook().toggleSideBar(bool, "resize");
}

// 判断是否可自动关闭菜单栏
let isAutoCloseSidebar = true;

useResizeObserver(appWrapperRef, entries => {
  if (isMobile) return;
  const entry = entries[0];
  const [{ inlineSize: width, blockSize: height }] = entry.borderBoxSize;
  useAppStoreHook().setViewportSize({ width, height });
  setLayout(width <= 760 ? "vertical" : "mix");
  /** width app-wrapper类容器宽度
   * 0 < width <= 760 隐藏侧边栏
   * 760 < width <= 990 折叠侧边栏
   * width > 990 展开侧边栏
   */
  if (width > 0 && width <= 760) {
    // 只在进入窄屏时关闭菜单，避免布局重排打断侧栏展开。
    if (set.device !== "mobile") toggle("mobile", false);
    isAutoCloseSidebar = true;
  } else if (width > 760 && width <= 990) {
    if (isAutoCloseSidebar) {
      toggle("desktop", false);
      isAutoCloseSidebar = false;
    }
  } else if (width > 990 && !set.sidebar.isClickCollapse) {
    toggle("desktop", true);
    isAutoCloseSidebar = true;
  } else {
    toggle("desktop", false);
    isAutoCloseSidebar = false;
  }
});

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

useEventListener(window, "keydown", (event: KeyboardEvent) => {
  if (event.isComposing) return;
  const mod = event.metaKey || event.ctrlKey;
  if (mod && event.key.toLowerCase() === "k") {
    event.preventDefault();
    emitter.emit("owlOpenSearch");
    return;
  }
  if (mod && event.key.toLowerCase() === "b") {
    event.preventDefault();
    useAppStoreHook().toggleSideBar();
    return;
  }
  if (event.altKey && event.key.toLowerCase() === "r") {
    event.preventDefault();
    emitter.emit("owlRefreshView");
    return;
  }
  if (event.altKey && event.key.toLowerCase() === "t") {
    event.preventDefault();
    toggleTheme();
    return;
  }
  if (isEditableTarget(event.target)) return;
  if (event.key === "[") {
    event.preventDefault();
    useAppStoreHook().toggleSideBar();
  } else if (event.key === "?") {
    event.preventDefault();
    shortcutsOpen.value = !shortcutsOpen.value;
  }
});

const openShortcutsHandler = () => {
  shortcutsOpen.value = true;
};

const openSearchHandler = () => {
  searchOpen.value = true;
};

onMounted(() => {
  emitter.on("owlOpenShortcuts", openShortcutsHandler);
  emitter.on("owlOpenSearch", openSearchHandler);
  if (isMobile) {
    setLayout("vertical");
    toggle("mobile", false);
  }
});

onBeforeUnmount(() => {
  emitter.off("owlOpenShortcuts", openShortcutsHandler);
  emitter.off("owlOpenSearch", openSearchHandler);
});

const LayHeader = defineComponent({
  name: "LayHeader",
  render() {
    return h(
      "div",
      {
        class: { "fixed-header": set.fixedHeader, "owl-header": true },
        style: [
          set.hideTabs && layout.value.includes("horizontal")
            ? isDark.value
              ? "box-shadow: 0 1px 4px #0d0d0d"
              : "box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08)"
            : ""
        ]
      },
      {
        default: () => {
          if (pureSetting.hiddenSideBar) return [h(LayTag)];
          if (layout.value === "vertical") {
            return [
              h(LayNavbar, null, { default: () => h(LayTag) }),
              h(PageHeading)
            ];
          }
          return [h(LayNavbar, null, { default: () => h(LayTag) })];
        }
      }
    );
  }
});
</script>

<template>
  <div
    ref="appWrapperRef"
    :class="['app-wrapper', set.classes]"
    :style="{ '--owl-header-height': `${headerHeight}px` }"
  >
    <LayBanner />
    <div class="app-frame">
      <div
        v-show="
          set.device === 'mobile' &&
          set.sidebar.opened &&
          layout.includes('vertical')
        "
        class="app-mask"
        @click="useAppStoreHook().toggleSideBar()"
      />
      <NavVertical
        v-show="
          !pureSetting.hiddenSideBar &&
          (layout.includes('vertical') || layout.includes('mix'))
        "
      />
      <div
        :class="[
          'main-container',
          pureSetting.hiddenSideBar ? 'main-hidden' : ''
        ]"
      >
        <div v-if="set.fixedHeader" class="layout-body">
          <LayHeader />
          <!-- 主体内容 -->
          <LayContent :fixed-header="set.fixedHeader" />
        </div>
        <el-scrollbar v-else class="layout-body">
          <el-backtop
            :title="t('buttons.pureBackTop')"
            target=".main-container .el-scrollbar__wrap"
          >
            <BackTopIcon />
          </el-backtop>
          <LayHeader />
          <!-- 主体内容 -->
          <LayContent :fixed-header="set.fixedHeader" />
        </el-scrollbar>
      </div>
      <SearchModal v-model:value="searchOpen" />
      <el-dialog
        v-model="shortcutsOpen"
        append-to-body
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        align-center
        width="min(500px, 92vw)"
        title="键盘快捷键速查"
      >
        <div class="owl-sc-list">
          <div><span>打开菜单搜索</span><span><kbd>⌘</kbd><kbd>K</kbd></span></div>
          <div><span>折叠 / 展开左侧导航</span><span><kbd>⌘</kbd><kbd>B</kbd> 或 <kbd>[</kbd></span></div>
          <div><span>局部刷新当前页面</span><span><kbd>Alt</kbd><kbd>R</kbd></span></div>
          <div><span>切换浅色 / 深色模式</span><span><kbd>Alt</kbd><kbd>T</kbd></span></div>
          <div><span>打开快捷键速查表</span><span><kbd>?</kbd></span></div>
        </div>
      </el-dialog>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.app-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;

  &::after {
    display: table;
    clear: both;
    content: "";
  }

  &.mobile.openSidebar {
    position: fixed;
    top: 0;
  }
}

.app-frame {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  transform: translateZ(0);
}

.layout-body {
  height: 100%;
}

.app-mask {
  position: absolute;
  top: 0;
  z-index: 2001;
  width: 100%;
  height: 100%;
  background: #000;
  opacity: 0.3;
}

.re-screen {
  margin-top: 12px;
}

.owl-sc-list {
  display: flex;
  flex-direction: column;
  > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 0;
    border-bottom: 1px solid var(--owl-line);
    font-size: 13.5px;
    color: var(--el-text-color-regular);
    &:last-child { border-bottom: 0; }
  }
  kbd {
    display: inline-grid;
    place-items: center;
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    margin-left: 4px;
    border-radius: 5px;
    font-family: ui-monospace, Menlo, Consolas, monospace;
    font-size: 11px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    background: var(--owl-heading);
    border: 1px solid var(--el-border-color);
  }
}
</style>

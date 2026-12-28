import { defineStore } from "pinia";
import {
  type appType,
  store,
  platformConfig,
  storageLocal,
  deviceDetection
} from "./dependencies";

export const useAppStore = defineStore({
  id: "pure-app",
  state: (): appType => ({
    sidebar: {
      opened:
        storageLocal().getItem<StorageConfigs>(
          `${platformConfig.storageNamespace()}layout`
        )?.sidebarStatus ?? platformConfig.get().SidebarStatus,
      withoutAnimation: false,
      isClickCollapse: false
    },
    // 默认固定为混合导航模式
    layout: "mix",
    device: deviceDetection() ? "mobile" : "desktop",
    // 浏览器窗口的可视区域大小
    viewportSize: {
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight
    }
  }),
  getters: {
    getSidebarStatus(state) {
      return state.sidebar.opened;
    },
    getDevice(state) {
      return state.device;
    },
    getViewportWidth(state) {
      return state.viewportSize.width;
    },
    getViewportHeight(state) {
      return state.viewportSize.height;
    }
  },
  actions: {
    TOGGLE_SIDEBAR(opened?: boolean, resize?: string) {
      // 手机菜单是临时浮层，开关不应写入桌面侧栏偏好。
      if (this.device === "mobile") {
        this.sidebar.withoutAnimation = Boolean(resize);
        this.sidebar.opened = opened ?? !this.sidebar.opened;
        return;
      }
      const layout = storageLocal().getItem<StorageConfigs>(
        `${platformConfig.storageNamespace()}layout`
      );
      if (opened && resize) {
        this.sidebar.withoutAnimation = true;
        this.sidebar.opened = true;
        layout.sidebarStatus = true;
      } else if (!opened && resize) {
        this.sidebar.withoutAnimation = true;
        this.sidebar.opened = false;
        layout.sidebarStatus = false;
      } else if (!opened && !resize) {
        this.sidebar.withoutAnimation = false;
        this.sidebar.opened = !this.sidebar.opened;
        this.sidebar.isClickCollapse = !this.sidebar.opened;
        layout.sidebarStatus = this.sidebar.opened;
      }
      storageLocal().setItem(`${platformConfig.storageNamespace()}layout`, layout);
    },
    async toggleSideBar(opened?: boolean, resize?: string) {
      await this.TOGGLE_SIDEBAR(opened, resize);
    },
    toggleDevice(device: string) {
      this.device = device;
    },
    setLayout(_layout?: string) {
      this.layout = "mix";
    },
    setViewportSize(size) {
      this.viewportSize = size;
    },
    setSortSwap(val) {
      this.sortSwap = val;
    }
  }
});

export function useAppStoreHook() {
  return useAppStore(store);
}

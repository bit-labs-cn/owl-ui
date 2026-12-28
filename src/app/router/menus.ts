import { defineStore } from "pinia";
import { store } from "../../../core/store";
import type { cacheType } from "../../../ui/navigation/storeTypes";
import { constantMenus } from "./instance";
import {
  ascending,
  filterTree,
  filterNoPermissionTree,
  formatFlatteningRoutes
} from "../../../core/router/menu";

export const usePermissionStore = defineStore({
  id: "pure-permission",
  state: () => ({
    // 静态路由生成的菜单
    constantMenus,
    // 整体路由生成的菜单（静态、动态）
    wholeMenus: [],
    // 整体路由（一维数组格式）
    flatteningRoutes: [],
    // 缓存页面keepAlive
    cachePageList: []
  }),
  actions: {
    /** 组装整体路由生成的菜单 */
    handleWholeMenus(routes: any[]) {
      this.wholeMenus = filterNoPermissionTree(
        filterTree(ascending(this.constantMenus.concat(routes)))
      );
      this.flatteningRoutes = formatFlatteningRoutes(
        this.constantMenus.concat(routes)
      );
    },
    /** 门户模式下只展示当前子系统返回的菜单 */
    handleSubAppMenus(routes: any[]) {
      this.wholeMenus = filterNoPermissionTree(filterTree(ascending(routes)));
      this.flatteningRoutes = formatFlatteningRoutes(routes);
    },
    /** 离开子系统时清掉侧边栏与扁平路由 */
    clearDynamicMenus() {
      this.wholeMenus = [];
      this.flatteningRoutes = [];
      this.cachePageList = [];
    },
    cacheOperate({ mode, name }: cacheType) {
      const delIndex = this.cachePageList.findIndex(v => v === name);
      switch (mode) {
        case "refresh":
          this.cachePageList = this.cachePageList.filter(v => v !== name);
          break;
        case "add":
          this.cachePageList.push(name);
          break;
        case "delete":
          delIndex !== -1 && this.cachePageList.splice(delIndex, 1);
          break;
      }
    },
    /** 清空缓存页面 */
    clearAllCachePage() {
      this.wholeMenus = [];
      this.cachePageList = [];
    }
  }
});

export function usePermissionStoreHook() {
  return usePermissionStore(store);
}

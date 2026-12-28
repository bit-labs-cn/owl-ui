import { accountStorage } from "../../../core/storage/accountStorage";
import type { RouteRecordRaw } from "vue-router";
import { router } from "./instance";
import { withoutLoginRoutes } from "./login";
import {
  ascending,
  filterTree,
  isOneOfArray,
  filterNoPermissionTree,
  formatFlatteningRoutes,
  formatTwoStageRoutes,
  getHistoryMode
} from "../../../core/router/menu";
import { isProxy, toRaw } from "vue";
import { useTimeoutFn } from "@vueuse/core";
import { isString, cloneDeep, isIncludeAllChildren } from "@pureadmin/utils";
import { platformConfig } from "../../../core/config";
import { handleTree } from "../../../core/utils/tree";
import { type menuType, routerArrays } from "../../../ui/navigation/types";
import { useMultiTagsStoreHook } from "../../../ui/navigation/tabs";
import { usePermissionStoreHook } from "./menus";
import type { SubsystemMenuContribution } from "../../../core/subsystem/types";
import { subAppPortal } from "../../../core/router/subAppPortal";
import { uiKitRegistry } from "../../../ui/contracts/layout";

import { subsystemRegistry } from "../../../core/subsystem/registry";

// 动态路由
import { userAPI } from "../../../core/api/user";

const IFrame = uiKitRegistry.routeComponent("frame");

function getParentPaths(value: string, routes: RouteRecordRaw[], key = "path") {
  // 深度遍历查找
  function dfs(routes: RouteRecordRaw[], value: string, parents: string[]) {
    for (let i = 0; i < routes.length; i++) {
      const item = routes[i];
      // 返回父级path
      if (item[key] === value) return parents;
      // children不存在或为空则不递归
      if (!item.children || !item.children.length) continue;
      // 往下查找时将当前path入栈
      parents.push(item.path);

      if (dfs(item.children, value, parents).length) return parents;
      // 深度遍历查找未找到时当前path 出栈
      parents.pop();
    }
    // 未找到时返回空数组
    return [];
  }

  return dfs(routes, value, []);
}

/** 查找对应 `path` 的路由信息 */
function findRouteByPath(path: string, routes: RouteRecordRaw[]) {
  let res = routes.find((item: { path: string }) => item.path == path);
  if (res) {
    return isProxy(res) ? toRaw(res) : res;
  } else {
    for (let i = 0; i < routes.length; i++) {
      if (
        routes[i].children instanceof Array &&
        routes[i].children.length > 0
      ) {
        res = findRouteByPath(path, routes[i].children);
        if (res) {
          return isProxy(res) ? toRaw(res) : res;
        }
      }
    }
    return null;
  }
}

function addPathMatch() {
  if (!router.hasRoute("pathMatch")) {
    router.addRoute({
      path: "/:pathMatch(.*)",
      name: "pathMatch",
      redirect: "/error/404"
    });
  }
}

function getRouteUniqueKey(route: RouteRecordRaw): string {
  return `${String(route.name ?? "")}::${route.path ?? ""}`;
}

function dedupeRoutesByNamePath(
  routes: RouteRecordRaw[] = []
): RouteRecordRaw[] {
  const seen = new Set<string>();
  const result: RouteRecordRaw[] = [];

  routes.forEach(route => {
    const key = getRouteUniqueKey(route);
    if (seen.has(key)) return;
    seen.add(key);
    result.push(route);
  });

  return result;
}

function findRouteByName(
  routes: RouteRecordRaw[] = [],
  targetName: string
): RouteRecordRaw | null {
  for (const route of routes) {
    if ((route.name as string) === targetName) {
      return route;
    }
    if (route.children?.length) {
      const matched = findRouteByName(route.children, targetName);
      if (matched) return matched;
    }
  }
  return null;
}

/** 将子系统菜单贡献按 targetMenuName 合并到后端菜单树 */
function mergeMenuContributionsByName(
  baseMenus: RouteRecordRaw[] = [],
  contributions: SubsystemMenuContribution[] = []
): RouteRecordRaw[] {
  if (!contributions.length) return baseMenus;

  const mergedMenus = cloneDeep(baseMenus);

  contributions.forEach(contribution => {
    const parentRoute = findRouteByName(
      mergedMenus,
      contribution.targetMenuName
    );

    if (!parentRoute) {
      console.warn(
        `[subsystem-menu] target menu "${contribution.targetMenuName}" not found, skip contribution. Check backend menu API response for actual route "name" of the parent.`
      );
      return;
    }

    const parentChildren = parentRoute.children ?? [];
    const contributionMenus = (
      cloneDeep(contribution.menus ?? []) as any[]
    ).map((m: any) => {
      if (!m.meta) m.meta = {};
      if (m.meta.showLink === undefined) m.meta.showLink = true;
      return m;
    });
    parentRoute.children = dedupeRoutesByNamePath(
      parentChildren.concat(contributionMenus)
    );
    ascending(parentRoute.children as any[]);
    if ((import.meta as any).env?.DEV) {
      console.log(
        `[subsystem-menu] merged ${contributionMenus.length} item(s) under "${contribution.targetMenuName}"`
      );
    }
  });

  return mergedMenus;
}

type DynamicRouteMark = { name: string; path: string };

const dynamicRouteMarks: DynamicRouteMark[] = [];

function rememberDynamicRoute(route: RouteRecordRaw) {
  dynamicRouteMarks.push({
    name: route.name ? String(route.name) : "",
    path: route.path ?? ""
  });
}

/** 卸掉上一次按子系统挂上的动态路由。 */
export function removeDynamicRoutes() {
  const marks = dynamicRouteMarks.splice(0, dynamicRouteMarks.length);
  if (!marks.length) return;
  const names = new Set(marks.map(mark => mark.name).filter(Boolean));
  const paths = new Set(marks.map(mark => mark.path).filter(Boolean));
  names.forEach(name => {
    if (router.hasRoute(name)) router.removeRoute(name);
  });
  const rootRoute = router.options.routes.find(route => route.path === "/");
  if (rootRoute?.children?.length) {
    const kept = rootRoute.children.filter(child => {
      const name = child.name ? String(child.name) : "";
      if (name && names.has(name)) return false;
      if (child.path && paths.has(child.path)) return false;
      return true;
    });
    // 原地删，保留与 matcher 共用的 children 数组
    rootRoute.children.splice(0, rootRoute.children.length, ...kept);
  }
}

function publishMenus(routes: any[], menusOnly: boolean) {
  if (menusOnly) {
    usePermissionStoreHook().handleSubAppMenus(routes);
    return;
  }
  usePermissionStoreHook().handleWholeMenus(routes);
}

/** 处理动态路由（后端返回的路由） */
function handleAsyncRoutes(routeList, options?: { menusOnly?: boolean }) {
  const menusOnly = options?.menusOnly === true;
  if (menusOnly) removeDynamicRoutes();
  // 若后端返回扁平列表（含 parentId、无 children），先转为树再合并
  let baseForMerge = routeList ?? [];
  const looksFlat =
    Array.isArray(baseForMerge) &&
    baseForMerge.length > 0 &&
    baseForMerge.some((r: any) => r.parentId != null) &&
    !baseForMerge.some(
      (r: any) => Array.isArray(r.children) && r.children.length > 0
    );
  if (looksFlat) {
    baseForMerge = handleTree(
      baseForMerge as any[],
      "id",
      "parentId",
      "children"
    );
  }
  const mergedRouteList = withoutLoginRoutes(
    mergeMenuContributionsByName(
      baseForMerge,
      subsystemRegistry.contributions()
    )
  );

  if (mergedRouteList.length === 0) {
    publishMenus(mergedRouteList, menusOnly);
  } else {
    const removeRouteFromChildrenTree = (
      routes: RouteRecordRaw[] = [],
      target: RouteRecordRaw
    ) => {
      routes.forEach(route => {
        if (!route.children?.length) return;
        route.children = route.children.filter(
          child =>
            child.path !== target.path &&
            (!target.name || child.name !== target.name)
        );
        removeRouteFromChildrenTree(route.children, target);
        if (
          route.redirect &&
          !route.children.some(child => child.path === route.redirect)
        ) {
          route.redirect = route.children[0]?.path;
        }
      });
    };

    const rootRoute = router.options.routes.find(route => route.path === "/");
    const rootChildren = rootRoute
      ? (rootRoute.children ?? (rootRoute.children = []))
      : [];

    formatFlatteningRoutes(addAsyncRoutes(mergedRouteList)).forEach(
      (v: RouteRecordRaw) => {
        // 目录节点只参与菜单渲染，不注册为可导航路由（避免父级误绑 GIS 等页面组件）
        if (v.children?.length) {
          return;
        }

        // noLayout 页面作为顶级路由注入，不挂载到根 Layout 下
        if (v.meta?.noLayout) {
          if (v?.name && router.hasRoute(v.name)) {
            router.removeRoute(v.name);
          }
          if (rootRoute?.children?.length) {
            removeRouteFromChildrenTree(rootRoute.children, v);
            rootRoute.children = rootRoute.children.filter(
              child =>
                child.path !== v.path && (!v.name || child.name !== v.name)
            );
          }
          router.addRoute(v);
          if (menusOnly) rememberDynamicRoute(v);
          return;
        }

        if (!rootRoute) return;
        if (rootChildren.findIndex(value => value.path === v.path) !== -1) {
          return;
        }

        // 仅挂到 Home(Layout) 的 children；禁止 router.addRoute(v) 顶级注册，否则会丢失 layout
        if (v?.name && router.hasRoute(v.name)) {
          router.removeRoute(v.name);
        }
        rootChildren.push(v);
        if (menusOnly) {
          rememberDynamicRoute(v);
          // 当前窗口里 getRoutes() 拿到的是另一份 children，再 addRoute 整页布局会把刚加的页面冲掉
          if (router.hasRoute("Home")) router.addRoute("Home", v);
        }
      }
    );

    if (rootRoute) {
      ascending(rootChildren);
      if (!menusOnly) {
        const layoutRoute = router.getRoutes().find(n => n.path === "/");
        if (layoutRoute) router.addRoute(layoutRoute);
      }
    }
    publishMenus(mergedRouteList, menusOnly);
  }
  if (!menusOnly && !useMultiTagsStoreHook().getMultiTagsCache) {
    useMultiTagsStoreHook().handleTags("equal", [
      ...routerArrays,
      ...usePermissionStoreHook().flatteningRoutes.filter(
        v => v?.meta?.fixedTag
      )
    ]);
  }
  addPathMatch();
}

/** 初始化路由（`new Promise` 写法防止在异步请求中造成无限循环）*/
function initRouter(subApp?: string) {
  const app = subAppPortal.isEnabled() && subApp ? subApp : undefined;
  const menusOnly = Boolean(app);
  const key = subAppPortal.routeCacheKey(app);
  const apply = (data: unknown) => {
    handleAsyncRoutes(cloneDeep(data), { menusOnly });
  };
  if (platformConfig.get()?.CachingAsyncRoutes) {
    // 开启动态路由缓存本地localStorage
    const asyncRouteList = accountStorage().getItem(key) as any;
    if (asyncRouteList && asyncRouteList?.length > 0) {
      return new Promise(resolve => {
        apply(asyncRouteList);
        resolve(router);
      });
    } else {
      return new Promise((resolve, reject) => {
        userAPI
          .getAsyncRoutes(app)
          .then(({ data }) => {
            apply(data);
            accountStorage().setItem(key, data);
            resolve(router);
          })
          .catch(reject);
      });
    }
  } else {
    // 未开启动态路由缓存时，清理历史缓存，避免旧会话污染路由结构
    accountStorage().removeItem(key);
    return new Promise((resolve, reject) => {
      userAPI
        .getAsyncRoutes(app)
        .then(({ data }) => {
          apply(data);
          resolve(router);
        })
        .catch(reject);
    });
  }
}

function visibleChildren(route: any) {
  return (route?.children ?? []).filter(
    (child: any) => child && child.meta?.showLink !== false
  );
}

/** 与侧边栏一致：多子项，或子项要求显示父级时，这一项是可展开目录。 */
function rendersAsSubMenu(route: any) {
  const children = visibleChildren(route);
  if (!children.length) return false;
  if (children[0]?.meta?.showParent) return true;
  return children.length > 1;
}

function isFullScreenMenu(route: any) {
  return route?.meta?.noLayout === true || route?.meta?.target === "_blank";
}

function firstLeafMenu(route: any, skipFullScreen = false): any {
  if (!route || route.meta?.showLink === false) return undefined;
  const children = visibleChildren(route);
  if (children.length) {
    for (const child of children) {
      const leaf = firstLeafMenu(child, skipFullScreen);
      if (leaf?.path) return leaf;
    }
    return undefined;
  }
  if (skipFullScreen && isFullScreenMenu(route)) return undefined;
  return route.path ? route : undefined;
}

/** 优先取第一个目录下的第一个普通菜单。大屏（无布局或新窗口）跳过，避免一进来就铺满。 */
function firstEnteredMenu(menus: any[]) {
  const list = menus ?? [];
  const firstSubMenu = list.find(rendersAsSubMenu);
  const ordered = firstSubMenu
    ? [firstSubMenu, ...list.filter(menu => menu !== firstSubMenu)]
    : list;
  for (const menu of ordered) {
    const leaf = firstLeafMenu(menu, true);
    if (leaf?.path) return leaf;
  }
  for (const menu of ordered) {
    const leaf = firstLeafMenu(menu, false);
    if (leaf?.path) return leaf;
  }
  return undefined;
}

/** 进入一个或多个子系统。app 例："user,sms" 或 ["user", "sms"]。 */
export async function enterSubApp(app: string | string[]) {
  const name = subAppPortal.normalizeParameter(app);
  if (!name) return;
  subAppPortal.select(name);
  useMultiTagsStoreHook().handleTags("equal", []);
  await initRouter(name);
  const topMenu = firstEnteredMenu(usePermissionStoreHook().wholeMenus ?? []);
  if (!topMenu?.path) {
    await router.replace("/unauthorized");
    return;
  }
  useMultiTagsStoreHook().handleTags("equal", [
    {
      path: topMenu.path,
      name: topMenu.name,
      meta: topMenu.meta
    }
  ]);
  if (topMenu.name && router.hasRoute(topMenu.name)) {
    await router.push({ name: topMenu.name });
    return;
  }
  await router.push(topMenu.path);
}

/** 回到门户，卸掉当前子系统的动态路由和标签。 */
export async function leaveSubApp() {
  subAppPortal.clear();
  removeDynamicRoutes();
  usePermissionStoreHook().clearDynamicMenus();
  useMultiTagsStoreHook().handleTags("equal", []);
  await router.replace(subAppPortal.home());
}

/**
 * 将多级嵌套路由处理成一维数组
 * @param routesList 传入路由
 * @returns 返回处理后的一维路由
 */
/** 处理缓存路由（添加、删除、刷新） */
function handleAliveRoute({ name }: ToRouteType, mode?: string) {
  switch (mode) {
    case "add":
      usePermissionStoreHook().cacheOperate({
        mode: "add",
        name
      });
      break;
    case "delete":
      usePermissionStoreHook().cacheOperate({
        mode: "delete",
        name
      });
      break;
    case "refresh":
      usePermissionStoreHook().cacheOperate({
        mode: "refresh",
        name
      });
      break;
    default:
      usePermissionStoreHook().cacheOperate({
        mode: "delete",
        name
      });
      useTimeoutFn(() => {
        usePermissionStoreHook().cacheOperate({
          mode: "add",
          name
        });
      }, 100);
  }
}

/** 按 path/name 精确匹配子系统视图模块，避免 `/xinren-water` 误命中首个子路径 */
function resolveViewModuleIndex(keys: string[], route: RouteRecordRaw): number {
  const component =
    typeof route.component === "string" ? String(route.component) : "";
  const path = component.startsWith("/")
    ? component.replace(/\.(vue|tsx)$/, "")
    : String(route.path ?? "");
  const name = String(route.name ?? "");
  if (!path && !name) return -1;

  const exactIdx = keys.findIndex(
    k => k === `${path}.vue` || k === `${path}.tsx`
  );
  if (exactIdx >= 0) return exactIdx;

  // 只接受完整路径段。多个模块有同名子路径时禁止猜测目标。
  const matches = keys
    .map((key, index) => ({ key, index }))
    .filter(
      ({ key }) =>
        path &&
        key.replace(/\.(vue|tsx)$/, "").endsWith("/" + path.replace(/^\//, ""))
    );
  if (matches.length === 1) return matches[0].index;

  if (name) {
    const nameIdx = keys.findIndex(
      k => k.endsWith(`/${name}.vue`) || k.endsWith(`/${name}.tsx`)
    );
    if (nameIdx >= 0) return nameIdx;
  }

  return -1;
}

/** 过滤后端传来的动态路由 重新生成规范路由 */
function addAsyncRoutes(arrRoutes: Array<RouteRecordRaw>) {
  if (!arrRoutes || !arrRoutes.length) return;
  const modulesRoutes = subsystemRegistry.viewModules();
  const modulesRoutesKeys = Object.keys(modulesRoutes);
  arrRoutes.forEach((v: RouteRecordRaw) => {
    v.meta.backstage = true;
    if (v?.children && v.children.length) {
      if (!v.name) {
        v.name = (v.children[0].name as string) + "Parent";
      }
      // 目录节点仅用于菜单，不绑定页面组件
      delete v.component;
      addAsyncRoutes(v.children);
      if (!v.redirect) {
        const firstChild = v.children[0];
        v.redirect = firstChild?.redirect || firstChild?.path;
      }
      return;
    }
    if (v.meta?.frameSrc) {
      v.component = IFrame;
    } else {
      const index = resolveViewModuleIndex(modulesRoutesKeys, v);
      if (index >= 0) {
        v.component = modulesRoutes[modulesRoutesKeys[index]];
      }
    }
  });
  return arrRoutes;
}

/** 获取路由历史模式 https://next.router.vuejs.org/zh/guide/essentials/history-mode.html */
function getAuths(): Array<string> {
  return router.currentRoute.value.meta.auths as Array<string>;
}

/** 是否有按钮级别的权限（根据路由`meta`中的`auths`字段进行判断）*/
function hasAuth(value: string | Array<string>): boolean {
  if (!value) return false;
  /** 从当前路由的`meta`字段里获取按钮级别的所有自定义`code`值 */
  const metaAuths = getAuths();
  if (!metaAuths) return false;
  const isAuths = isString(value)
    ? metaAuths.includes(value)
    : isIncludeAllChildren(value, metaAuths);
  return isAuths ? true : false;
}

function handleTopMenu(route) {
  if (route?.children?.length) {
    const visible = route.children.filter(
      cur => cur && cur.meta?.showLink !== false
    );
    const candidates = visible.length ? visible : route.children;
    const next =
      (route.redirect && candidates.find(cur => cur.path === route.redirect)) ||
      candidates[0];
    return handleTopMenu(next);
  }
  return route;
}

/** 获取所有菜单中的第一个菜单（顶级菜单）*/
function getTopMenu(tag = false): menuType {
  const firstMenu = usePermissionStoreHook().wholeMenus[0];
  const topMenu = handleTopMenu(firstMenu?.children?.[0] ?? firstMenu);
  if (tag && topMenu) {
    useMultiTagsStoreHook().handleTags("push", topMenu);
  }
  return topMenu;
}

export {
  hasAuth,
  getAuths,
  ascending,
  filterTree,
  initRouter,
  getTopMenu,
  addPathMatch,
  isOneOfArray,
  getHistoryMode,
  addAsyncRoutes,
  getParentPaths,
  findRouteByPath,
  handleAliveRoute,
  formatTwoStageRoutes,
  formatFlatteningRoutes,
  filterNoPermissionTree
};

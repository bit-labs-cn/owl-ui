import { loginPath, registerLoginRoute } from "./login";
import { subsystemRegistry } from "../../../core/subsystem/registry";
import {
  accountStorage,
  tabAccountsEnabled
} from "../../../core/storage/accountStorage";
import Cookies from "js-cookie";
import { siteTitle } from "../../../core/config/siteBrand";
import NProgress from "../progress";
import { uiKitRegistry } from "../../../ui/contracts/layout";
import { useMultiTagsStoreHook } from "../../../ui/navigation/tabs";
import { usePermissionStoreHook } from "./menus";
import { useUserStoreHook } from "../../../core/auth/session";
import { isUrl, openLink, cloneDeep, isAllEmpty } from "@pureadmin/utils";
import {
  ascending,
  getTopMenu,
  initRouter,
  isOneOfArray,
  findRouteByPath,
  handleAliveRoute,
  removeDynamicRoutes,
  formatFlatteningRoutes
} from "./utils";
import { subAppPortal } from "../../../core/router/subAppPortal";
import { type RouteRecordRaw, type RouteComponent } from "vue-router";
import {
  type DataInfo,
  userKey,
  getToken,
  removeToken,
  multipleTabsKey
} from "../../../core/auth/token";

import {
  router,
  constantMenus,
  constantRoutes,
  remainingPaths
} from "./instance";
export { router, constantMenus, constantRoutes, remainingPaths };

/** 重置路由 */
export function resetRouter() {
  usePermissionStoreHook().clearAllCachePage();
}

/** 路由白名单 */
const whiteList = [loginPath, "/oauth-callback"];

/** 门户首页这次导航尚未匹配到已注册路由时，记住所在地址，避免反复重进。 */
let pendingPortalHomeFullPath = "";

router.beforeEach(async (to: ToRouteType, _from, next) => {
  if (to.meta?.keepAlive) {
    handleAliveRoute(to, "add");
    // 页面整体刷新和点击标签页刷新
    if (_from.name === undefined || _from.name === "Redirect") {
      handleAliveRoute(to);
    }
  }
  const userInfo = accountStorage().getItem<DataInfo<number>>(userKey);
  NProgress.start();
  const externalLink = isUrl(to?.name as string);
  if (!externalLink) {
    to.matched.some(item => {
      if (!item.meta.title) return "";
      const Title = siteTitle();
      if (Title)
        document.title = `${uiKitRegistry.translate(item.meta.title)} | ${Title}`;
      else document.title = uiKitRegistry.translate(item.meta.title);
    });
  }
  /** 如果已经登录并存在登录信息后不能跳转到路由白名单，而是继续保持在当前页面 */
  function toCorrectRoute() {
    whiteList.includes(to.fullPath) ? next(_from.fullPath) : next();
  }
  // 只有宿主构建时声明的公开独立页可以匿名直达。动态菜单不能扩大访问范围。
  if (
    to.meta?.anonymous &&
    to.meta.noLayout &&
    subsystemRegistry.isPublicRoute(to.path, to.name)
  ) {
    return next();
  }
  if (
    (tabAccountsEnabled()
      ? getToken()?.accessToken
      : Cookies.get(multipleTabsKey)) &&
    userInfo
  ) {
    if (
      tabAccountsEnabled() &&
      to.path === "/login" &&
      to.query.account === "add"
    ) {
      return next();
    }
    await useUserStoreHook().ensurePermissionsFresh();
    if (subAppPortal.isEnabled()) {
      const appFromUrl = subAppPortal.readAppFromLocation();
      if (appFromUrl) subAppPortal.select(appFromUrl);
      const home = subAppPortal.home();
      const currentApp = subAppPortal.current();
      // 登录后的跳转发生在路由注入之后，能直接匹配。
      // 刷新时若这次匹配还没带上首页，直接 next() 会停在空匹配上，界面空白。
      const enterPortalHome = () => {
        const matchedHome = to.matched.some(record => record.path === home);
        if (matchedHome) {
          pendingPortalHomeFullPath = "";
          next();
          return;
        }
        const registered = router
          .getRoutes()
          .some(record => record.path === home);
        if (registered && pendingPortalHomeFullPath !== to.fullPath) {
          pendingPortalHomeFullPath = to.fullPath;
          next({
            path: home,
            query: to.query,
            hash: to.hash,
            replace: true
          });
          return;
        }
        pendingPortalHomeFullPath = "";
        next();
      };
      if (!currentApp) {
        if (to.path === home) return enterPortalHome();
        const hasConcretePage = to.matched.some(
          record =>
            record.path !== "/" &&
            record.name !== "pathMatch" &&
            record.path !== "/:pathMatch(.*)"
        );
        if (!hasConcretePage) {
          return next({ path: home, replace: true });
        }
        return next();
      }
      if (to.path === home) {
        subAppPortal.clear();
        removeDynamicRoutes();
        usePermissionStoreHook().clearDynamicMenus();
        useMultiTagsStoreHook().handleTags("equal", []);
        return enterPortalHome();
      }
    }
    // 无权限跳转403页面
    if (to.meta?.roles && !isOneOfArray(to.meta?.roles, userInfo?.roles)) {
      return next({ path: "/error/403" });
    }
    if (_from?.name) {
      // name为超链接
      if (externalLink) {
        openLink(to?.name as string);
        NProgress.done();
      } else {
        if (to.path === "/") {
          const first = getTopMenu(true);
          if (first?.path && first.path !== "/") {
            return next({ path: first.path, replace: true });
          }
        }
        toCorrectRoute();
      }
    } else {
      // 刷新或直接输入地址：须先完成动态路由注入，再放行，避免先命中 404
      if (
        usePermissionStoreHook().wholeMenus.length === 0 &&
        to.path !== "/login"
      ) {
        try {
          await initRouter(
            subAppPortal.isEnabled() ? subAppPortal.current() : undefined
          );
        } catch (error: any) {
          if (error?.response?.status === 401) {
            removeToken();
            return next({ path: "/login", replace: true });
          }
          throw error;
        }
        if (!getTopMenu(false)?.path) {
          if (to.path === "/unauthorized") return next();
          return next({ path: "/unauthorized", replace: true });
        }
        // 子系统未指定 "/" 的 redirect 时，直接落到当前账号的第一个可用菜单
        if (to.path === "/") {
          const first = getTopMenu(true);
          if (first?.path && first.path !== "/") {
            return next({ path: first.path, replace: true });
          }
        }
        if (!useMultiTagsStoreHook().getMultiTagsCache) {
          const { path } = to;
          const matchedRoute =
            findRouteByPath(path, usePermissionStoreHook().flatteningRoutes) ??
            findRouteByPath(path, router.options.routes[0]?.children ?? []);
          getTopMenu(true);
          // query、params模式路由传参数的标签页不在此处处理
          if (matchedRoute && matchedRoute.meta?.title) {
            if (
              isAllEmpty(matchedRoute.parentId) &&
              matchedRoute.meta?.backstage
            ) {
              // 此处为动态顶级路由（目录）
              const firstVisibleRoute =
                matchedRoute.children?.[0] ?? matchedRoute;
              const { path, name, meta } = firstVisibleRoute;
              useMultiTagsStoreHook().handleTags("push", {
                path,
                name,
                meta
              });
            } else {
              const { path, name, meta } = matchedRoute;
              useMultiTagsStoreHook().handleTags("push", {
                path,
                name,
                meta
              });
            }
          }
        }
        return next({ ...to, replace: true });
      }
      if (to.path === "/") {
        const first = getTopMenu(true);
        if (first?.path && first.path !== "/") {
          return next({ path: first.path, replace: true });
        }
      }
      toCorrectRoute();
    }
  } else {
    if (to.path !== "/login") {
      if (whiteList.indexOf(to.path) !== -1) {
        next();
      } else {
        removeToken();
        next({ path: "/login" });
      }
    } else {
      next();
    }
  }
});

router.afterEach(() => {
  NProgress.done();
});

// ─── 子系统路由注入 ───

/** 注册子系统切换页。component 缺省时使用提示页。 */
export function installSubAppPortalRoute(component?: RouteComponent) {
  if (router.hasRoute("SubAppPortal")) {
    router.removeRoute("SubAppPortal");
  }
  router.addRoute({
    path: "/apps",
    name: "SubAppPortal",
    component: component ?? uiKitRegistry.routeComponent("portal"),
    meta: {
      title: "子系统",
      showLink: false,
      noLayout: true
    }
  });
}

/**
 * 将已注册子系统的静态路由注入到 router 实例和菜单数据中。
 * 必须在 `subsystemRegistry.register()` 之后、`router.isReady()` 之前调用。
 *
 * 处理逻辑与框架 handleAsyncRoutes 保持一致：
 *   1. 保持原始层级合并到 constantMenus（供侧边栏菜单渲染）
 *   2. 拍平为一维后逐条注入 "/" 根路由的 children（供 vue-router 匹配）
 */
export function applySubsystemRoutes() {
  const subsystemRoutes = registerLoginRoute(
    router,
    subsystemRegistry.routes(),
    uiKitRegistry.routeComponent("login")
  );
  if (!subsystemRoutes.length) return;

  const allRoutes = ascending(subsystemRoutes.flat(Infinity));
  const rootRoute = router.options.routes.find(route => route.path === "/");
  let preferredRootRedirect: string | undefined;

  // 1. 保持原始层级合并到 constantMenus（菜单渲染用）
  allRoutes.forEach(route => constantMenus.push(route));

  // 2. 拍平后注入 "/" 根路由，与 handleAsyncRoutes 使用相同的注入方式
  const flattened = formatFlatteningRoutes(cloneDeep(allRoutes));

  flattened.forEach((v: RouteRecordRaw) => {
    // 子系统定义了 "/" 且带 redirect 时，优先将系统根路由重定向到该地址
    if (v.path === "/") {
      if (typeof v.redirect === "string") preferredRootRedirect = v.redirect;
      return;
    }

    // meta.noLayout：新窗口/全屏页，作为顶级路由注入，不经过根 Layout
    if ((v.meta as any)?.noLayout) {
      if (router.hasRoute(v?.name as string)) return;
      router.addRoute(v);
      return;
    }

    if (
      router.options.routes[0].children.findIndex(
        value => value.path === v.path
      ) !== -1
    ) {
      return;
    }

    // 父级目录路由（有 children、component 是 Layout）去掉 component，
    // 避免与 "/" 根路由的 Layout 产生双重嵌套
    if (v.children?.length) {
      delete v.component;
    }

    router.options.routes[0].children.push(v);
    ascending(router.options.routes[0].children);
    if (!router.hasRoute(v?.name as string)) router.addRoute(v);
    const flattenRouters: any = router.getRoutes().find(n => n.path === "/");
    router.addRoute(flattenRouters);
  });

  if (
    rootRoute &&
    preferredRootRedirect &&
    rootRoute.redirect !== preferredRootRedirect
  ) {
    rootRoute.redirect = preferredRootRedirect;
    router.addRoute(rootRoute);
  }

  // 3. 同步更新 permission store 的 constantMenus
  try {
    usePermissionStoreHook().constantMenus = constantMenus;
  } catch {
    // store 尚未初始化时忽略，后续 handleWholeMenus 会使用最新的 constantMenus
  }
}

export default router;

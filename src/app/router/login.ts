import type { Router, RouteComponent, RouteRecordRaw } from "vue-router";

export const loginPath = "/login";
const loginName = "Login";

interface RouteIdentity {
  path: string;
  name?: string | symbol;
}

function isLoginRoute(route: RouteIdentity) {
  return route.path === loginPath || route.name === loginName;
}

function containsLoginRoute(routes: RouteConfigsTable[]): boolean {
  return routes.some(
    route => isLoginRoute(route) || containsLoginRoute(route.children ?? [])
  );
}

export function withoutLoginRoutes(routes: RouteRecordRaw[]): RouteRecordRaw[] {
  return routes.filter(route => {
    if (isLoginRoute(route)) return false;
    if (route.children?.length) {
      route.children = withoutLoginRoutes(route.children);
      return route.children.length > 0;
    }
    return true;
  });
}

/** 首次导航前只注册一条登录路由，业务菜单无权替换此入口。 */
export function registerLoginRoute(
  router: Router,
  routes: RouteConfigsTable[],
  fallback: RouteComponent
) {
  if (routes.some(route => containsLoginRoute(route.children ?? []))) {
    throw new Error("登录路由必须在子系统顶层注册");
  }
  const overrides = routes.filter(isLoginRoute);
  const custom = overrides[0];
  if (overrides.length > 1) throw new Error("多个模块声明了登录路由 /login");
  if (
    custom &&
    (custom.path !== loginPath ||
      !custom.component ||
      custom.redirect ||
      custom.children?.length)
  ) {
    throw new Error("登录路由必须是带独立页面组件的顶级 /login 路由");
  }

  router.addRoute({
    path: loginPath,
    name: loginName,
    component: custom?.component ?? fallback,
    meta: {
      title: custom?.meta?.title ?? "menus.pureLogin",
      showLink: false,
      noLayout: true,
      hiddenTag: true
    }
  });
  return routes.filter(route => !isLoginRoute(route));
}

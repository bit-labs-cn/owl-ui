import {
  createRouter,
  type Router,
  type RouteRecordRaw,
  type RouteComponent
} from "vue-router";
import remainingRouter from "./modules/remaining";
import { loginPath } from "./login";
import {
  ascending,
  formatFlatteningRoutes,
  formatTwoStageRoutes,
  getHistoryMode
} from "../../../core/router/menu";

/** 自动导入框架核心静态路由 */
const modules: Record<string, any> = import.meta.glob(
  ["./modules/**/*.ts", "!./modules/**/remaining.ts"],
  {
    eager: true
  }
);

/** 框架核心路由（未做任何处理） */
const coreRoutes = [];

Object.keys(modules).forEach(key => {
  coreRoutes.push(modules[key].default);
});

/** 导出处理后的静态路由（三级及以上的路由全部拍成二级） */
export const constantRoutes: Array<RouteRecordRaw> = formatTwoStageRoutes(
  formatFlatteningRoutes(ascending(coreRoutes.flat(Infinity)))
);

/** 用于渲染菜单，保持原始层级 */
export const constantMenus: Array<RouteComponent> = ascending(
  coreRoutes.flat(Infinity)
).concat(...remainingRouter);

/** 不参与菜单的路由 */
export const remainingPaths = [
  loginPath,
  ...remainingRouter.map(route => route.path)
];

/** 创建路由实例 */
export const router: Router = createRouter({
  history: getHistoryMode(import.meta.env.VITE_ROUTER_HISTORY),
  routes: constantRoutes.concat(...(remainingRouter as any)),
  strict: true,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (from.meta.saveSrollTop) {
      return {
        left: 0,
        top: document.documentElement.scrollTop || document.body.scrollTop
      };
    }
    return { left: 0, top: 0 };
  }
});

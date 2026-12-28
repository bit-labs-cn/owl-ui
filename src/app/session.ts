import { watch, type App } from "vue";
import {
  requestsInFlight,
  requestNotice,
  sessionExpired
} from "../../core/http";
import { useUserStoreHook } from "../../core/auth/session";
import { message } from "../../ui/feedback/message";
import { useMultiTagsStoreHook } from "../../ui/navigation/tabs";
import { routerArrays } from "../../ui/navigation/types";
import { usePermissionStoreHook } from "./router/menus";
import { removeDynamicRoutes } from "./router/utils";
import { router } from "./router/instance";
import progress from "./progress";

export function connectSession(app: App) {
  const user = useUserStoreHook();
  const menus = usePermissionStoreHook();
  const tabs = useMultiTagsStoreHook();
  const stop = [
    watch(requestsInFlight, count =>
      count ? progress.start() : progress.done()
    ),
    watch(
      requestNotice,
      notice => {
        if (notice) message(notice.text, { type: notice.type });
      },
      { flush: "sync" }
    ),
    watch(sessionExpired, () => {
      if (router.currentRoute.value.path === "/login") return;
      message("未登录或登录已过期", { type: "warning" });
      user.logOut();
    }),
    watch(
      () => user.navigationVersion,
      () => {
        removeDynamicRoutes();
        tabs.handleTags("equal", [...routerArrays]);
        menus.clearDynamicMenus();
      },
      { flush: "sync" }
    ),
    watch(
      () => user.logoutVersion,
      () => {
        void router.replace("/login");
      }
    ),
    watch(
      () => menus.flatteningRoutes,
      routes => {
        for (const route of routes) {
          if (route.meta?.fixedTag) tabs.handleTags("push", route);
        }
      }
    ),
    watch(
      () =>
        Array.isArray(tabs.multiTags)
          ? tabs.multiTags.map(tab => tab.name)
          : [],
      names => {
        menus.cachePageList = menus.cachePageList.filter(name =>
          names.includes(name)
        );
      }
    )
  ];
  app.onUnmount(() => stop.forEach(dispose => dispose()));
}

import { $t } from "../../../../core/utils/i18nKey";
import { uiKitRegistry } from "../../../../ui/contracts/layout";

const Layout = uiKitRegistry.layoutComponent();

/**
 * 根布局容器。不再内置默认 welcome 页，首页由子系统通过静态路由（`path: "/"` 的 redirect）
 * 或动态菜单自行决定；未指定时在路由守卫中跳转到当前账号的第一个可用菜单。
 */
export default {
  path: "/",
  name: "Home",
  component: Layout,
  meta: {
    icon: "ep:home-filled",
    title: $t("menus.pureHome"),
    showLink: false,
    rank: 0
  },
  children: [
    {
      path: "/profile",
      name: "UserProfile",
      component: uiKitRegistry.routeComponent("profile"),
      meta: {
        title: "个人中心",
        showLink: false
      }
    },
    {
      path: "/preferences",
      name: "UserPreferences",
      component: () => {
        const loader = uiKitRegistry.require().views.preferences;
        return loader ? loader() : uiKitRegistry.routeComponent("profile")();
      },
      meta: {
        title: "系统设置",
        showLink: false
      }
    }
  ]
} satisfies RouteConfigsTable;

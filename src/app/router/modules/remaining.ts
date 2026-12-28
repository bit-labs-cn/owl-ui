import { $t } from "../../../../core/utils/i18nKey";
import { uiKitRegistry } from "../../../../ui/contracts/layout";

const Layout = uiKitRegistry.layoutComponent();

export default [
  {
    path: "/oauth-callback",
    name: "OAuthCallback",
    component: uiKitRegistry.routeComponent("oauthCallback"),
    meta: {
      title: "关联账号",
      showLink: false,
      rank: 104
    }
  },
  {
    path: "/unauthorized",
    name: "Unauthorized",
    component: uiKitRegistry.routeComponent("unauthorized"),
    meta: {
      title: "系统未授权",
      showLink: false,
      rank: 103
    }
  },
  {
    path: "/redirect",
    component: Layout,
    meta: {
      title: $t("status.pureLoad"),
      showLink: false,
      rank: 102
    },
    children: [
      {
        path: "/redirect/:path(.*)",
        name: "Redirect",
        component: uiKitRegistry.routeComponent("redirect")
      }
    ]
  }
] satisfies Array<RouteConfigsTable>;

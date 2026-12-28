import { storeToRefs } from "pinia";
import { platformConfig } from "../../../../core/config";
import { siteLogoURL, siteTitle } from "../../../../core/config/siteBrand";
import { useRouter } from "vue-router";
import { emitter } from "../../state/events";
import Avatar from "../../../../assets/user.jpg";
import { getTopMenu } from "../../../../src/app/router/utils";
import { useFullscreen } from "@vueuse/core";
import type { routeMetaType } from "../../../../ui/navigation/types";
import { transformI18n } from "../../../../src/app/plugins/i18n";
import { router, remainingPaths } from "../../../../src/app/router";
import { computed, type CSSProperties } from "vue";
import { useAppStoreHook } from "../../state/app";
import { useUserStoreHook } from "../../../../core/auth/session";
import { useGlobal, isAllEmpty } from "@pureadmin/utils";
import { usePermissionStoreHook } from "../../../../src/app/router/menus";
import ExitFullscreen from "@iconify-icons/ri/fullscreen-exit-fill";
import Fullscreen from "@iconify-icons/ri/fullscreen-fill";

const errorInfo =
  "The current routing configuration is incorrect, please check the configuration";

export function useNav() {
  const pureApp = useAppStoreHook();
  const routers = useRouter().options.routes;
  const { isFullscreen, toggle } = useFullscreen();
  const { wholeMenus } = storeToRefs(usePermissionStoreHook());
  /** 平台`layout`中所有`el-tooltip`的`effect`配置，默认`light` */
  const tooltipEffect = platformConfig.get()?.TooltipEffect ?? "light";

  const getDivStyle = computed((): CSSProperties => {
    return {
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      overflow: "hidden"
    };
  });

  /** 头像（如果头像为空则使用 src/assets/user.jpg ） */
  const userAvatar = computed(() => {
    return isAllEmpty(useUserStoreHook()?.avatar)
      ? Avatar
      : useUserStoreHook()?.avatar;
  });

  /** 昵称（如果昵称为空则显示用户名） */
  const username = computed(() => {
    return isAllEmpty(useUserStoreHook()?.nickname)
      ? useUserStoreHook()?.username
      : useUserStoreHook()?.nickname;
  });

  /** 设置国际化选中后的样式 */
  const getDropdownItemStyle = computed(() => {
    return (locale, t) => {
      return {
        background: locale === t ? "var(--owl-solid)" : "",
        color: locale === t ? "#fff" : "var(--el-text-color-primary)"
      };
    };
  });

  const getDropdownItemClass = computed(() => {
    return (locale, t) => {
      return locale === t ? "" : "dark:hover:!text-primary";
    };
  });

  const isCollapse = computed(() => {
    return !pureApp.getSidebarStatus;
  });

  const device = computed(() => {
    return pureApp.getDevice;
  });

  const { $storage } = useGlobal<GlobalPropertiesApi>();
  const layout = computed(() => {
    return $storage?.layout?.layout;
  });

  const title = computed(() => siteTitle());

  /** 动态title */
  function changeTitle(meta: routeMetaType) {
    const Title = siteTitle();
    if (Title) document.title = `${transformI18n(meta.title)} | ${Title}`;
    else document.title = transformI18n(meta.title);
  }

  /** 跳转个人中心 */
  function toProfile() {
    router.push("/profile");
  }

  function backTopMenu() {
    router.push(getTopMenu()?.path);
  }

  function toggleSideBar() {
    pureApp.toggleSideBar();
  }

  function handleResize(menuRef) {
    menuRef?.handleResize();
  }

  function firstLeafRoute(node: any): any {
    if (!node?.children?.length) return node;
    const visible = node.children.filter(
      (child: any) => child && child.meta?.showLink !== false
    );
    const candidates = visible.length ? visible : node.children;
    const preferred =
      (node.redirect &&
        candidates.find((child: any) => child.path === node.redirect)) ||
      candidates[0];
    return firstLeafRoute(preferred);
  }

  function resolvePath(route) {
    if (!route.children) return console.error(errorInfo);
    const httpReg = /^http(s?):\/\//;
    const leaf = firstLeafRoute(route);
    const routeChildPath = leaf?.path;
    if (!routeChildPath) return route.redirect || route.path;
    if (httpReg.test(routeChildPath)) {
      return route.path + "/" + routeChildPath;
    } else {
      return routeChildPath;
    }
  }

  function menuSelect(indexPath: string) {
    if (wholeMenus.value.length === 0 || isRemaining(indexPath)) return;
    emitter.emit("changLayoutRoute", indexPath);
  }

  /** 判断路径是否参与菜单 */
  function isRemaining(path: string) {
    return remainingPaths.includes(path);
  }

  /** 侧栏标志。系统配置里的图片地址优先，否则用内置 /logo.png。 */
  function getLogo() {
    return siteLogoURL();
  }

  return {
    title,
    device,
    layout,
    toProfile,
    routers,
    $storage,
    isFullscreen,
    Fullscreen,
    ExitFullscreen,
    toggle,
    backTopMenu,
    getDivStyle,
    changeTitle,
    toggleSideBar,
    menuSelect,
    handleResize,
    resolvePath,
    getLogo,
    isCollapse,
    pureApp,
    username,
    userAvatar,
    tooltipEffect,
    getDropdownItemStyle,
    getDropdownItemClass
  };
}

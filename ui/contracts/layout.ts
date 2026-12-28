import type { App, Component } from "vue";
import type { ConfirmationService } from "../feedback/types";

/**
 * 视图加载器。核心层只负责路由结构，具体页面/布局由 UI 套件注册。
 * 统一使用异步加载，保证与 vue-router 的懒加载语义一致。
 */
export type OwlViewLoader = () => Promise<Component>;

/** 核心层路由需要引用的 UI 视图集合 */
export interface OwlCoreViews {
  /** 登录页 */
  login: OwlViewLoader;
  /** 第三方登录回调绑定页 */
  oauthCallback: OwlViewLoader;
  /** 无权限页 */
  unauthorized: OwlViewLoader;
  /** 个人中心 */
  profile: OwlViewLoader;
  /** 偏好与系统设置页（可选） */
  preferences?: OwlViewLoader;
  /** 子系统门户页 */
  portal: OwlViewLoader;
  /** 刷新中转页 */
  redirect: OwlViewLoader;
  /** iframe 外链页 */
  frame: OwlViewLoader;
  /** 403 */
  error403: OwlViewLoader;
  /** 404 */
  error404: OwlViewLoader;
  /** 500 */
  error500: OwlViewLoader;
}

export interface OwlActionProps {
  action:
    | "edit"
    | "delete"
    | "view"
    | "add"
    | "members"
    | "role"
    | "permissions"
    | "qr"
    | "archive"
    | "copy";
  label: string;
  disabled?: boolean;
}

/** 一套 UI 皮肤向核心层提供的全部能力 */
export const requiredComponents = [
  "OwlButton",
  "OwlAction",
  "OwlDialog",
  "OwlDrawer",
  "OwlTable",
  "OwlTableBar",
  "OwlSearchBar",
  "OwlDialogHost",
  "Perms",
  "Auth",
  "CaptchaDialog",
  "AccountPicker"
] as const;

export interface OwlLayout {
  name: string;
  components: Record<(typeof requiredComponents)[number], Component> &
    Record<string, Component>;
  preferences?: (app: App, config: PlatformConfigs) => void;
  appearance: () => {
    isDark: import("vue").ComputedRef<boolean>;
    toggleTheme: () => void;
  };
  icon: (icon: any, attrs?: any) => Component;
  avatar: string;
  confirmation: ConfirmationService;
  /** 根组件（通常为 App.vue） */
  root: Component;
  /** 布局组件加载器 */
  layout: OwlViewLoader;
  /** 核心路由引用的视图 */
  views: OwlCoreViews;
  /** 文案国际化转换；未提供时原样返回 */
  translate?: (message: any) => string;
  /** 创建 app 后立即安装：指令、全局组件、tippy、字体图标等 */
  installApp?: (app: App) => void | Promise<void>;
  /** 路由就绪后安装：i18n、Element Plus、图表、动画等插件 */
  installPlugins?: (app: App, config: PlatformConfigs) => void | Promise<void>;
}

/** 已注册的界面套件。页面组件在真正渲染时才读取，所以可以在路由模块加载时先拿到加载器。 */
export class UiKitRegistry {
  private kit: OwlLayout | null = null;

  register(next: OwlLayout): void {
    this.kit = next;
  }

  isRegistered(): boolean {
    return this.kit !== null;
  }

  require(): OwlLayout {
    if (!this.kit) {
      throw new Error("owl-ui: 尚未注册界面套件。请在应用入口指定 layout。");
    }
    return this.kit;
  }

  layoutComponent(): OwlViewLoader {
    return () => this.require().layout();
  }

  routeComponent(name: keyof OwlCoreViews): OwlViewLoader {
    return () => this.require().views[name]();
  }

  translate(message: any): string {
    if (this.kit?.translate) return this.kit.translate(message);
    return typeof message === "string" ? message : "";
  }
}

export const uiKitRegistry = new UiKitRegistry();

export function defineLayout(layout: OwlLayout): OwlLayout {
  for (const name of requiredComponents) {
    if (!layout.components?.[name])
      throw new Error("布局 " + layout.name + " 缺少组件 " + name);
  }
  for (const name of [
    "login",
    "oauthCallback",
    "portal",
    "unauthorized",
    "profile",
    "frame",
    "redirect",
    "error403",
    "error404",
    "error500"
  ] as const) {
    if (typeof layout.views?.[name] !== "function")
      throw new Error("布局 " + layout.name + " 缺少视图 " + name);
  }
  return layout;
}

export function useAppearance() {
  return uiKitRegistry.require().appearance();
}

export function useRenderIcon(icon: unknown, attrs?: object) {
  return uiKitRegistry.require().icon(icon, attrs);
}

export function defaultAvatar() {
  return uiKitRegistry.require().avatar;
}

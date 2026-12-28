import { listenForAccountLogout } from "../../core/auth/session";
import { setupStore } from "../../core/store";
import { platformConfig } from "../../core/config";
import { loadPublicSettings } from "../../core/config/loadPublicSettings";
import { setHttpTimeout } from "../../core/http";
import { createApp, type App as VueApp, type Component } from "vue";
import { DialogService, dialogKey } from "../../ui/dialog/service";
import { loginDestination } from "../../ui/composables/accounts";
import { getTopMenu, initRouter } from "./router/utils";
import { connectSession } from "./session";
import { registerLayout } from "./layout";
import type { OwlLayout } from "../../ui/contracts/layout";
import type { ExtensionOverrides } from "../../ui/slots/extensions";
import { subsystemRegistry } from "../../core/subsystem/registry";
import router, {
  applySubsystemRoutes,
  installSubAppPortalRoute
} from "./router";
import { subAppPortal } from "../../core/router/subAppPortal";
import type { SubsystemDefinition } from "../../core/subsystem/types";
import { configureAccountStorage } from "../../core/storage/accountStorage";
import { i18n } from "./plugins/i18n";
import { menuIconKey } from "../../ui/navigation/menuIcons";
import { extensionKey } from "../../ui/slots/context";

export interface SplitSubAppOptions {
  /** 开启后，只有携带 app 名称时才加载对应子系统菜单 */
  enable: boolean;
  /** 离开子系统时回到的路径，由宿主决定 */
  home?: string;
  /** 宿主自己的入口页组件，由宿主挂到自己的路由上 */
  customEntry?: Component;
}

export interface OwlAppOptions {
  layout: OwlLayout;
  /** 同一浏览器保存多个账号，每个标签页独立选择。 */
  tabAccounts?: boolean;
  views?: Partial<Omit<OwlLayout["views"], "login">>;
  extensions?: ExtensionOverrides;
  subsystems?: SubsystemDefinition[];
  splitSubApp?: SplitSubAppOptions;
}

type OwlSplashController = {
  set: (percent: number, text?: string, phase?: string) => void;
  done: () => void;
};

function owlSplash(): OwlSplashController | undefined {
  return (window as Window & { __owlSplash?: OwlSplashController }).__owlSplash;
}

/** 仅由宿主组合已选布局与子系统。 */
export async function createOwlApp(options: OwlAppOptions): Promise<VueApp> {
  // 1. 注册子系统（在 router 使用前将路由和视图模块写入 registry）
  configureAccountStorage(options.tabAccounts ?? false);
  subsystemRegistry.register(options.subsystems ?? []);
  if (options.splitSubApp?.enable) {
    subAppPortal.setEnabled(true);
    subAppPortal.setHome(options.splitSubApp.home ?? "/");
  }

  const kit = registerLayout(options.layout, options.views);
  const app = createApp(kit.root);
  app.provide(dialogKey, new DialogService());
  app.provide(loginDestination, async () => {
    await initRouter();
    return getTopMenu(true)?.path || "/unauthorized";
  });

  // 2. UI 层安装指令、全局组件与轻量插件
  for (const [name, component] of Object.entries(kit.components)) {
    app.component(name, component);
  }
  await kit.installApp?.(app);

  // 3. 加载平台配置 → 初始化 store
  const config = await platformConfig.load(app);
  platformConfig.scopePreferences(kit.name);
  owlSplash()?.set(80, "正在准备运行环境", "环境");
  const httpTimeout = platformConfig.get()?.HttpTimeout;
  if (httpTimeout != null) {
    setHttpTimeout(httpTimeout);
  }
  setupStore(app);
  connectSession(app);
  subsystemRegistry.prepare(app, (locale, messages) =>
    i18n.global.mergeLocaleMessage(locale, messages)
  );
  app.provide(
    menuIconKey,
    new Map(
      options.subsystems?.flatMap(sub => Object.entries(sub.menuIcons ?? {}))
    )
  );
  app.provide(extensionKey, {
    items: options.subsystems?.flatMap(sub => sub.extensions ?? []) ?? [],
    policy: options.extensions ?? {}
  });
  kit.preferences?.(app, config);

  // 首次直达业务页之前， UI 层安装组件库、i18n、图表等重插件
  await kit.installPlugins?.(app, config);

  // 4. 先注入子系统静态路由，再安装 router。
  // app.use(router) 会立刻按地址栏做第一次匹配。装完再注入时，
  // 刷新门户首页（如 /apps/index）这次匹配是空的，放行后界面空白。
  applySubsystemRoutes();
  if (options.splitSubApp?.customEntry)
    installSubAppPortalRoute(options.splitSubApp.customEntry);
  app.use(router);

  await router.isReady();
  const stopListening = listenForAccountLogout();
  if (stopListening) app.onUnmount(stopListening);
  owlSplash()?.set(90, "正在读取基础数据", "数据");

  await loadPublicSettings();
  owlSplash()?.set(96, "马上进入系统", "进入");

  const mount = app.mount.bind(app);
  app.mount = ((...args: Parameters<VueApp["mount"]>) => {
    const mounted = mount(...args);
    owlSplash()?.done();
    return mounted;
  }) as VueApp["mount"];

  return app;
}

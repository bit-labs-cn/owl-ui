import type { App as VueApp } from "vue";
import App from "./App.vue";
import { MotionPlugin } from "@vueuse/motion";
import Table, { PureTable } from "@pureadmin/table";
import { ElForm } from "element-plus";
import { defineAsyncComponent } from "vue";
import { defineLayout } from "../../ui/contracts/layout";
import { router } from "../../src/app/router/instance";
import { injectResponsiveStorage } from "./state/preferences";
import { useColorMode } from "./state/colorMode";
import { IconifyIconOffline, IconifyIconOnline, FontIcon } from "./components/ReIcon";
import { useRenderIcon } from "./components/ReIcon/src/hooks";
import { PureTableBar } from "./components/RePureTableBar";
import { OwlDrawer, OwlDialog } from "./components/overlays";
import { Auth } from "./components/ReAuth";
import { Perms } from "./components/RePerms";
import ReCol from "./components/ReCol";
import OwlButton from "./components/Button";
import OwlAction from "./components/Action.vue";
import DialogHost from "./components/Dialog.vue";
import avatar from "../../assets/user.jpg";
import { registerMessageAdapter } from "../../ui/feedback/message";
import { closeAllElementMessage, elementMessageAdapter } from "./plugins/message";
import { transformI18n, useI18n } from "../../src/app/plugins/i18n";
import { confirmation } from "./plugins/confirmation";
import { useElementPlus } from "./plugins/elementPlus";
import { useEcharts } from "../../src/app/plugins/echarts";
import iconfontScript from "../../assets/iconfont/iconfont.js?raw";

import "element-plus/dist/index.css";
import "element-plus/theme-chalk/dark/css-vars.css";
import "animate.css";
import "nprogress/nprogress.css";
import "./styles/tailwind.css";
import "./styles/index.scss";
import "../../assets/iconfont/iconfont.css";
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";

/** 将字体图标写入 head（只需执行一次） */
function installIconfont(): void {
  if (document.getElementById("owl-ui-iconfont")) return;
  const el = document.createElement("script");
  el.id = "owl-ui-iconfont";
  el.textContent = iconfontScript;
  document.head.appendChild(el);
}

/** 注册指令、全局组件与 tippy */
async function installApp(app: VueApp): Promise<void> {
  document.documentElement.dataset.owlLayout = "workspace";
  const removeHome = router.addRoute({
    path: "/workspace",
    name: "OwlWorkspace",
    component: () => import("./shell/index.vue"),
    meta: { title: "我的工作台", showLink: false }
  });
  app.onUnmount(() => {
    removeHome();
    delete document.documentElement.dataset.owlLayout;
  });
  const directives = await import("./directives");
  Object.keys(directives).forEach(key => {
    app.directive(key, directives[key]);
  });

  app.component("IconifyIconOffline", IconifyIconOffline);
  app.component("IconifyIconOnline", IconifyIconOnline);
  app.component("FontIcon", FontIcon);

  registerMessageAdapter(elementMessageAdapter, closeAllElementMessage);
  const VueTippy = (await import("vue-tippy")).default;
  app.use(VueTippy);

  installIconfont();
}

export default defineLayout({
  name: "workspace",
  confirmation,
  icon: useRenderIcon,
  avatar,
  preferences: injectResponsiveStorage,
  appearance: useColorMode,
  components: {
    OwlButton,
    OwlAction,
    OwlSearchBar: ElForm,
    OwlTable: PureTable,
    OwlTableBar: PureTableBar,
    OwlDialogHost: DialogHost,
    OwlDialog,
    OwlDrawer,
    Auth,
    Perms,
    ReCol,
    AccountPicker: defineAsyncComponent(() => import("./views/login/components/AccountPicker.vue")),
    CaptchaDialog: defineAsyncComponent(() => import("./views/login/components/CaptchaDialog.vue")),
    ReNormalCountTo: defineAsyncComponent(() => import("./components/ReCountTo/src/normal")),
    ReText: defineAsyncComponent(() => import("./components/ReText")),
    Segmented: defineAsyncComponent(() => import("./components/ReSegmented")),
    ReCropperPreview: defineAsyncComponent(() => import("./components/AvatarCrop.vue")),
    ReAnimateSelector: defineAsyncComponent(() => import("./components/ReAnimateSelector"))
  },
  root: App,
  layout: () => import("./shell/index.vue"),
  views: {
    login: () => import("./views/login/index.vue"),
    oauthCallback: () => import("./views/login/oauth-callback.vue"),
    unauthorized: () => import("./views/error/unauthorized.vue"),
    profile: () => import("./views/profile/index.vue"),
    preferences: () => import("./views/preferences/index.vue"),
    portal: () => import("./views/portal/index.vue"),
    redirect: () => import("./shell/redirect.vue"),
    frame: () => import("./shell/frame.vue"),
    error403: () => import("./views/error/403.vue"),
    error404: () => import("./views/error/404.vue"),
    error500: () => import("./views/error/500.vue")
  },
  translate: transformI18n,
  installApp,
  installPlugins: (app, config) => {
    useEcharts(app);
    app.use(MotionPlugin).use(useI18n).use(useElementPlus).use(Table);
    void config;
  }
});

import { departments } from "./departments";
import { computed, defineComponent, h } from "vue";
import { RouterView } from "vue-router";
import ElementPlus, {
  ElMessageBox,
  ElButton,
  ElCol,
  ElDialog,
  ElDrawer,
  ElForm
} from "element-plus";
import "element-plus/dist/index.css";
import { PureTable } from "@pureadmin/table";
import {
  createOwlApp,
  defineLayout
} from "@bit-labs.cn/owl-ui";
import { hasPerms } from "@bit-labs.cn/owl-ui/core";
import Host from "./Host.vue";
import Login from "./Login.vue";
import DialogHost from "./DialogHost.vue";

const shell = async () => RouterView;
const login = async () => Login;
const permission = defineComponent({
  props: { value: String },
  setup:
    (props, { slots }) =>
    () =>
      hasPerms(props.value) ? slots.default?.() : null
});
const tableBar = defineComponent({
  props: { columns: Array },
  setup:
    (props, { slots }) =>
    () =>
      h("article", [
        slots.buttons?.(),
        slots.filters?.(),
        slots.default?.({ size: "default", dynamicColumns: props.columns })
      ])
});

const layout = defineLayout({
  name: "independent",
  confirmation: {
    open: ElMessageBox,
    confirm: ElMessageBox.confirm,
    prompt: ElMessageBox.prompt,
    alert: ElMessageBox.alert
  },
  root: Host,
  layout: shell,
  views: {
    login,
    oauthCallback: login,
    profile: shell,
    portal: shell,
    unauthorized: shell,
    redirect: shell,
    frame: shell,
    error403: shell,
    error404: shell,
    error500: shell
  },
  components: {
    OwlButton: ElButton,
    OwlTable: PureTable,
    OwlTableBar: tableBar,
    OwlDialogHost: DialogHost,
    OwlDialog: ElDialog,
    OwlDrawer: ElDrawer,
    OwlSearchBar: ElForm,
    Auth: permission,
    Perms: permission,
    AccountPicker: Login,
    CaptchaDialog: Login,
    ReCol: ElCol
  },
  icon: () => () => h("span", "·"),
  avatar: "",
  appearance: () => ({ isDark: computed(() => false), toggleTheme() {} }),
  installApp(app) {
    app.use(ElementPlus);
  }
});

createOwlApp({ layout, subsystems: [departments] }).then(app =>
  app.mount("#app")
);

# 子系统声明、加载和扩展

模块入口只提供声明。宿主通过静态 import 引入这些声明，builder 从入口解析包名和项目依赖。新增模块需要重新构建宿主。业务实现、插件和页面可以分别按需加载。

```ts
import { defineSubsystem } from "@bit-labs.cn/owl-ui";

export default defineSubsystem({
  name: "workorder",
  viewModulesPathPrefix: "/workorder",
  viewModules: import.meta.glob("./views/**/*.{vue,tsx}"),
  load: () => import("./runtime"),
  extensions: [{
    key: "workorder.todo",
    slot: "header.actions",
    order: 10,
    load: () => import("./components/TodoEntry.vue")
  }]
});
```

## 页面与初始化

- `routes` 声明匿名路径、直达页和静态重定向。普通后台页通过后端菜单与 `viewModules` 对应。不要在子系统中导入具体布局。
- 子系统在 `menuIcons` 里按完整路径声明图标用途，如 `menuIcons: { "/lift-care": "elevator" }`。默认布局的模块选择、侧栏、搜索结果与搜索历史共用[本地图标](../layouts/default/shell/hooks/menuGlyphs.ts)。未配置或布局不认识该用途时，菜单沿用原始 `meta.icon`，不改变路由和权限。
- `./views/list/index.vue` 在上例中对应 `/workorder/list/index`。未设置前缀时使用 `/` 加模块名。`menuContributions` 通过 `targetMenuName` 把子菜单挂到指定父菜单。
- 首次加载模块业务页前等待 `load()`。返回的模块可以导出 `install(app)` 和 `locales`。同一模块并发安装只执行一次，失败可重试。安装函数应幂等。设计器等仅个别页面需要的依赖放在对应页面。

## 注册独立登录页

在子系统入口登记一条顶级 `/login` 路由。应用首次导航前选择唯一的登录组件。没有模块声明时，使用布局自带的登录页。两个模块同时声明时启动报错，避免注册顺序改变实际入口。

```ts
import { defineSubsystem } from "@bit-labs.cn/owl-ui";

export default defineSubsystem({
  name: "customer",
  routes: [
    {
      path: "/login",
      name: "Login",
      component: () => import("./login/index.vue"),
      meta: { title: "登录" }
    }
  ]
});
```

路由固定使用名称 `Login`，独立于管理端外框、菜单与页签。它必须指向完整页面，不支持重定向或子路由。登录后下发的动态菜单不能覆盖该入口。

项目负责页面、表单校验、提交、验证码、多因素认证、租户选择、第三方登录入口及错误处理。可以从 `@bit-labs.cn/owl-ui/core` 使用 `userAPI` 和 `getDeviceId`，从 `@bit-labs.cn/owl-ui/ui` 使用 `useAccountLogin().finishLogin` 完成会话初始化与跳转。账号选择和第三方授权通道可分别使用 `useLoginAccounts` 和 `useOAuthLogin`。项目无需导入默认布局的私有文件。

示例见 `lift-care/frontend/admin/src/login/index.vue` 和同目录的 `useLiftCareLogin.ts`。原先的子系统登录页配置和宿主单独覆盖登录视图的方式已移除。

## 插槽

每个扩展使用唯一的 `key`。顶栏操作使用 `header.actions`，公告使用 `global.banner`，垂直侧栏底部使用 `sidebar.footer`，页面首尾使用 `page.before` 和 `page.after`。插槽组件独立加载，不依赖整套业务初始化。声明 `permission` 时按动作权限过滤。

宿主的 `extensions` 按标识控制扩展。例如 `{ "admin.notice": { order: 5 }, "workorder.todo": { hidden: true } }` 调整通知顺序并隐藏待办。提供 `load` 可替换实现。同一区域按 order 和 key 稳定排序。布局通过 `extensionKey` 和 `selectExtensions` 获取候选项并自行渲染。真实用法见 `owl-admin/frontend/admin/src/modules/notification/index.ts`。

<h1>OwlUI</h1>

[![license](https://img.shields.io/github/license/pure-admin/vue-pure-admin.svg)](LICENSE)

**中文** | [English](./README.en-US.md)

## 简介

`@bit-labs.cn/owl-ui` 是基于 [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin) 二次开发的 **Vue 3 企业级后台框架库**。它不是独立运行的应用，而是给宿主应用提供认证、动态路由、国际化和子系统扩展。界面与业务逻辑分层：`layouts/default` 是默认后台皮肤，`core` 是不含界面代码的核心层。

## 远程表格排序

从 `@bit-labs.cn/owl-ui/table-sort` 导入 `useTableSort`。每个列表在 setup 中创建一个实例，传入响应式分页对象和查询函数。

```ts
const tableSort = useTableSort(pagination, onSearch)
const params = { ...filters, ...tableSort.params() }
// 只在最新请求被接受时更新当前列表。
tableSort.accept(result.sortableFields)
```

在 `OwlTable` 上用 `v-bind="tableSort.bind(dynamicColumns)"` 传入列及事件，替换独立的 `:columns`。只给名单和可见列中 `prop` 一致的字段开启远程排序。点击新列、反向和取消均回到第一页，正常翻页保留排序。服务端仍负责验证字段和方向。

自定义表头可以通过 `canSort(prop)` 判断是否允许排序，`toggle(prop)` 切换顺序，`direction(prop)` 读取当前方向。排序表头的列名和箭头保持同一行。窄列会先收紧箭头两侧的留白。新增长标题时，请在紧凑、默认和宽松密度下检查最小列宽，确保文字和按钮都完整可见。

## 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| 框架 | Vue | ^3.5 |
| 路由 | vue-router | ^4.5 |
| 状态管理 | Pinia | ^2.3 |
| UI 组件 | Element Plus | ^2.11 |
| 国际化 | vue-i18n | ^10.0 |
| HTTP | Axios | ^1.7 |
| 图表 | ECharts | ^5.5 |
| 工具 | @vueuse/core | ^12.0 |
| 类型 | TypeScript | 5.6 |
| 构建 | Vite | ^6.0 |

> Node：`^18.18.0 || ^20.9.0 || >=22.0.0`。包管理器：pnpm >= 9。

## 目录与入口

| 目录 | 负责什么 |
| --- | --- |
| `core/` | 登录会话、权限、请求、账号存储和模块加载 |
| `ui/` | 组件接口、组合式函数、弹窗状态和插槽策略 |
| `layouts/default/` | 默认布局的组件、系统页面、视觉样式和动效 |
| `src/app/` | 装配应用、注册布局组件并接入路由 |
| `builder/` | 工作区依赖、Vite 预设与构建脚本 |

开发者在宿主入口指定一套布局。自定义布局可以放在客户项目中。业务模块只能依赖公共接口，禁止导入布局私有文件。详见[接入手册](docs/README.md)和[独立布局验证](tests/build-independent.mjs)。

## 快速开始

```ts
// frontend/admin/main.ts
import { createOwlApp } from "@bit-labs.cn/owl-ui";
import defaultLayout from "@bit-labs.cn/owl-ui/layouts/default";
import adminSubsystem from "@bit-labs.cn/owl-admin-ui";

createOwlApp({
  layout: defaultLayout,
  subsystems: [adminSubsystem]
}).then(app => app.mount("#app"));
```

### 子系统菜单贡献

子系统用 `menuContributions` 把菜单挂到已有菜单节点上。挂载点是目标菜单的路由 `name`。

```ts
import { defineSubsystem } from "@bit-labs.cn/owl-ui";

export default defineSubsystem({
  name: "liftvision",
  viewModulesPathPrefix: "/lift-vision",
  viewModules: import.meta.glob("./views/**/*.{vue,tsx}"),
  menuContributions: [
    {
      targetMenuName: "SystemManage",
      menus: [
        {
          path: "/lift-vision/device",
          name: "LiftVisionDevice",
          component: "/lift-vision/device/index",
          meta: {
            title: "设备管理",
            icon: "ep:monitor",
            rank: 20,
            roles: ["admin"]
          }
        }
      ]
    }
  ]
});
```

- `menus` 在动态路由装配时并进后端菜单树，再一起渲染。
- `targetMenuName` 对不上时，这条贡献会被跳过并留下告警，其他菜单不受影响。
- 同一父节点下按 `name + path` 去重。

### 替换登录页

默认使用项目选定布局的登录页。需要定制时，项目自行实现完整登录页，通过子系统的 [顶级 `/login` 路由](docs/03-subsystem-contract.md#注册独立登录页) 覆盖默认页。背景、文案、表单与验证步骤由该页面管理。

宿主在 `createOwlApp` 中设置 `tabAccounts: true`，即可为同一浏览器的各个标签页独立选择账号。此设置与登录页来源无关。

### 开发与构建

在宿主的 `frontend/admin` 里启动，不在本仓库根目录启动：

```bash
pnpm install
pnpm dev
pnpm build
```

`dev` / `build` 会调用 `owl-ui/builder/scripts/run-project.mjs`。

### 环境变量（宿主）

| 变量 | 说明 |
|------|------|
| `VITE_PUBLIC_PATH` | 公共基础路径 |
| `VITE_ROUTER_HISTORY` | `hash` 或 `history` |
| `VITE_HIDE_HOME` | 是否隐藏首页 |
| `VITE_HTTP_TIMEOUT` | 请求超时（毫秒）。缺省 `60000`，`0` 表示不超时 |
| `VITE_BASE_URL` | 接口根地址 |
| `VITE_PORT` | 开发服务端口 |

### 平台配置

宿主在 `public/platform-config.json` 里提供运行时配置：

```jsonc
{
  "Title": "后台管理",
  "FixedHeader": true,
  "Layout": "vertical",
  "Locale": "zh",
  "Industry": "enterprise",
  "HttpTimeout": 60000
}
```

`Layout` 的 `horizontal` 和 `mix` 决定默认皮肤用水平还是混合布局。`Industry` 选择[七套行业配色](docs/05-layout-theme-and-runtime-config.md#默认布局的行业配色)，缺省为企业服务。用户可在右上角系统配置的「主题颜色」预览、选择或自定义颜色，也可撤销或恢复项目配色。浅色、深色与自动模式保持独立。

## 状态管理

| Store | 职责 |
|-------|------|
| `user` | 用户信息、登录 / 登出、Token 刷新 |
| `permission` | 菜单树、路由扁平化、页面缓存 |
| `app` | 布局模式、侧栏、设备和视口 |
| `multiTags` | 已打开页面 |
| `settings` | 标题、固定顶栏、隐藏侧栏 |

## 致谢

本项目基于 [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin)，感谢原作者 [xiaoxian521](https://github.com/xiaoxian521) 和社区贡献者。

## 许可证

[MIT © 2020-present, pure-admin](./LICENSE)

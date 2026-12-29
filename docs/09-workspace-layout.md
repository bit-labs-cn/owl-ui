# Workspace 工作台布局

Workspace 使用窄图标栏切换模块，在分组导航内打开业务页。我的工作台提供概览、最近访问、我的收藏、全部页面四个视图。宽屏右侧显示个人面板，业务列表及较窄窗口中按需展开。窗口宽度不超过 860 像素时，导航改为覆盖式菜单。

## 预览

- 已在 Owl Launcher 启动管理端时，在该服务下访问 `/workspace.html#/workspace`。开发入口读取当前项目 `frontend/admin/workspace.ts` 提供的子系统清单，使用当前项目的认证、接口与权限。`owl-admin` 和 `lift-care` 各有独立清单。此入口只用于开发环境，既有 `main.ts` 不变。
- 在 `owl-ui` 目录执行 `node examples/workspace/preview.mjs` 生成 `dist/workspace.html`。可通过第一个参数指定输出文件。离线演示含模拟账号和菜单，业务页以可筛选的同组导航示例代替，不调用后端。预览需要本地已安装 Vue、Vite 和 builder 工具链。

## 宿主接入

通过包导出显式选择布局。保留原项目的业务模块和选项。完整示例见 [管理端示例入口](../examples/workspace/main.ts)。

```ts
import { createOwlApp } from "@bit-labs.cn/owl-ui";
import workspace from "@bit-labs.cn/owl-ui/layouts/workspace";
import subsystems from "./workspace";

createOwlApp({ layout: workspace, tabAccounts: true, subsystems })
  .then(app => app.mount("#app"));
```

登录后进入 `/workspace`，未授权账号进入无权限页面。宿主需保留这一工作台路径。门户模式继续使用原有子系统选择流程。工作台使用 `header.actions`、`global.banner`、`sidebar.footer`、`page.before` 和 `page.after` 扩展位置。页面图标支持子系统的 `menuIcons`。

## 系统设置

通过图标栏的齿轮或个人面板进入 `/preferences`。设置页支持按关键词搜索，选择后立即生效。

- 外观可选择浅色、深色、跟随系统，主题色支持预设和自定义。用作文字与实心按钮时，颜色会根据底色调整明度。
- 内容宽度限制工作台和业务页的最大宽度。表格密度作为列表初始值，单个列表仍可从工具栏临时切换。桌面导航与宽屏个人面板的开关和页面上的折叠按钮同步。
- 语言和明暗模式使用当前布局的偏好空间。中英文切换适用于设置、工作台固定文案和已提供翻译的组件，业务菜单名称由后端提供。时间格式控制个人面板的本地时钟。
- 主题色、内容宽度、密度、站点标志、时间格式、高对比度、减少动效和访问记录开关按当前账号、租户及子系统保存。Alt T 切换明暗，Alt P 切换个人面板。
- 关闭“记录最近访问”只暂停新增记录。“清空记录”只删除当前标签页对应账号和租户的记录。恢复默认设置保留账号、收藏和访问记录。

## 数据与交互

- 「复制链接」保留当前地址中的路由和查询参数。浏览器未提供剪贴板接口时尝试选区复制。若自动复制失败，弹窗会选中完整地址，方便手动复制。
- Ctrl K 或 ⌘ K 搜索菜单标题、路径和分组。方向键选择，回车打开。Ctrl B 或 ⌘ B 切换导航。菜单和搜索结果仅来自当前用户可见的菜单。
- 收藏和侧栏偏好按布局、用户、租户和子系统保存在本机。快捷访问优先展示收藏，剩余位置以当前可用页面补齐。
- 访问记录仅保存在当前标签页的 sessionStorage，最多保留 120 次菜单访问，只存菜单路径和时间。时间范围筛选仅统计这些记录，刷新业务页也计为一次访问。访问覆盖按当前可见路径去重，分组排行可切换页面数和访问次数。工作台不读取全员审计日志。
- 颜色、间距和响应式断点位于 `layouts/workspace/shell/workspace.scss` 和 `overview.scss`。业务列表、表单及弹窗样式由本布局的 `styles` 管理。

# 应用装配与依赖边界

从宿主的 `frontend/admin/main.ts` 开始。框架根入口公开 `createOwlApp`、`defineLayout` 和 `defineSubsystem`。默认布局单独从 `@bit-labs.cn/owl-ui/layouts/default` 引入。根入口不导出具体布局。

## 创建应用

```ts
import { createOwlApp } from "@bit-labs.cn/owl-ui";
import layout from "@bit-labs.cn/owl-ui/layouts/default";
import admin from "@bit-labs.cn/owl-admin-ui";

createOwlApp({ layout, subsystems: [admin] }).then(app => app.mount("#app"));
```

需要替换整套界面时，改为导入客户实现的布局。只替换登录页时，由项目[注册独立登录页](03-subsystem-contract.md#注册独立登录页)。示例见 `lift-care/frontend/admin/src/index.ts`。

## 启动顺序

1. 收集模块、路由和扩展声明，检查重复名称与路径，按宿主的 `tabAccounts` 设置选择账号存储方式。
2. 验证布局提供的组件。创建 Vue 应用，注入本应用的弹窗服务、扩展策略和登录后跳转规则。
3. 读取平台配置，安装 Pinia、布局偏好与插件。挂载路由前注入静态路径，支持刷新进入独立页。
4. 路由守卫检查会话与权限，按需拉取菜单、挂载页面。读取公开配置后完成挂载。

## 修改代码时如何选择目录

- 在 `core/` 维护不涉及视觉的会话、HTTP、菜单计算和数据存储。
- 在 `ui/` 维护交互契约和状态，不放 Vue 模板、渲染函数、样式、动效和布局实现。
- 在布局中实现系统视图、导航、主题、组件、插槽容器与布局专属 TS。
- 在 `src/app/` 组合以上模块。内部使用具体模块的相对引用，避免从本包入口导入自身。

## 验证

在安装了 builder 依赖的框架目录执行 `node --experimental-strip-types --test tests/*.test.mjs`，使用支持该参数的 Node。执行 `node tests/build-independent.mjs` 可在不含默认布局的临时副本中构建真实部门页。该集成测试依赖同一工作区的 owl-admin 包。

本地启动或重启服务统一通过 Owl Launcher，操作前查服务状态，操作后核对日志。构建使用宿主目录的 `pnpm build`。工作区配置由 builder 的脚本生成，不手工维护生成文件。

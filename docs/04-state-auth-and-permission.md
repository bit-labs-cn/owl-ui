# 状态、认证与权限

本篇说明 Pinia 模块划分、token 生命周期，以及 **roles / auths / perms** 三层权限模型及对应指令与组件。

## 概念说明

- **状态**　账号由 `core/auth/session.ts` 管理，菜单与缓存由 `src/app/router/menus.ts` 管理，标签页交互在 `ui/navigation/tabs.ts`，主题与外框偏好在 `layouts/default/state/`。
- **Token**：存取在 `core/auth/token.ts`（`setToken`、`getToken`、`removeToken`、`formatToken`），请求拦截器自动带 Authorization，过期后可走 refresh 队列。
  - `authorized-token`：Cookie，存 `accessToken`、`refreshToken`、`expires`。
  - `multiple-tabs`：Cookie，标记浏览器会话内已登录；关闭浏览器后失效。
  - `user-info`：localStorage，存用户资料与 roles/permissions。
- **三层权限**：
  - **roles**：路由/菜单级，`meta.roles`，用于过滤菜单与路由访问；无权限则不显示/不可访问。
  - **auths**：按钮/操作级，`meta.auths`，配合 `v-auth` 或 `<Auth>` 控制按钮显隐。
  - **perms**：用户权限码列表，与后端返回的 permissions 对应，用 `v-perms` 或 `<Perms>` 做细粒度控制。

## 代码入口

- Store 的安装入口为 `core/store/index.ts`。宿主传入 `tabAccounts: true` 后，各标签页独立选择账号，同源标签页接收退出通知。
- 认证工具：`core/auth/token.ts`
- 权限指令与组件：`layouts/default/directives/auth/`、`layouts/default/directives/perms/`、`layouts/default/components/ReAuth`、`layouts/default/components/RePerms`
- 动态路由与菜单过滤：`src/app/router/utils.ts` 中 `filterNoPermissionTree`（按 roles 过滤）
- 登录态判断：`src/app/router/index.ts` 的路由守卫（`multiple-tabs` Cookie + `user-info`）

## 标准用法

- 菜单/路由显隐：由后端返回的菜单 + 当前用户 roles 过滤，见 `filterNoPermissionTree`。
- 按钮显隐：在路由 meta 中配置 `auths`，在模板中使用 `v-auth="'xxx'"` 或 `<Auth value="xxx">`。
- 权限码：使用 `v-perms="['code1','code2']"` 或 `<Perms :value="['code1']">`，与用户 permissions 列表比对。
- 登出：`useUserStoreHook().logOut()`。它会清 token、清权限缓存、清子系统路由与标签，并回到登录页。

## 注意事项

- roles、auths、perms 三者不要混用：roles 管菜单/路由，auths 管路由下声明的按钮权限，perms 管通用权限码。
- Token 刷新与并发去重在 `core/auth/credentials.ts` 和 `core/auth/refresh.ts`，白名单包含 `/refresh-token`、`/login`。
- 401 统一由响应拦截器处理：弹一次提示并登出，并发请求不会重复登出。

## 完成定义

- 读者能区分三层权限并正确使用 store、auth 工具与指令/组件。

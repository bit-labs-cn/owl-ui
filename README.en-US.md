<h1>OwlUI</h1>

[![license](https://img.shields.io/github/license/pure-admin/vue-pure-admin.svg)](LICENSE)

**English** | [中文](./README.md)

## Introduction

`@bit-labs.cn/owl-ui` is a **Vue 3 admin framework** based on [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin). It is not a standalone app. Host applications use it for authentication, dynamic routes, i18n, and subsystems. The UI and business logic are separated: `layouts/default` is the default admin skin, and `core` is the layer without any UI code.

## Tech Stack

| Category | Technology | Version |
|----------|-----------|---------|
| Framework | Vue | ^3.5 |
| Router | vue-router | ^4.5 |
| State | Pinia | ^2.3 |
| UI | Element Plus | ^2.9 |
| I18n | vue-i18n | ^10.0 |
| HTTP | Axios | ^1.7 |
| Charts | ECharts | ^5.5 |
| Utilities | @vueuse/core | ^12.0 |
| Types | TypeScript | 5.6 |
| Build | Vite | ^6.0 |

> Node: `^18.18.0 || ^20.9.0 || >=22.0.0`. Package manager: pnpm >= 9.

## Application layers

The host selects a layout at build time. `core/` handles accounts, HTTP, permissions and subsystems. `ui/` holds contracts and interaction state. Each layout owns its components, styles and motion. `src/app/` wires those parts together. The build tools live in `builder/`.

See the [integration guide](docs/README.md) and [layout isolation test](tests/build-independent.mjs).

## Getting started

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

### Menu contributions

A subsystem can attach menus to an existing node. The mount point is that route's `name`.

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

- `menus` are merged into the backend menu tree while dynamic routes are built.
- A missing `targetMenuName` skips that contribution and logs a warning.
- Siblings are deduped by `name + path`.

### Replacing the login page

The selected layout supplies the default login page. For a custom experience, implement the entire page and its sign-in flow in the project. Register it as a [top-level `/login` route](docs/03-subsystem-contract.md#注册独立登录页) in one subsystem.

Set `tabAccounts: true` in `createOwlApp` to let each browser tab select its own account. This session setting applies to both default and custom pages.

### Develop and build

Start from the host `frontend/admin`, not from this repo root:

```bash
pnpm install
pnpm dev
pnpm build
```

Those scripts call `owl-ui/builder/scripts/run-project.mjs`.

### Environment variables (host)

| Variable | Description |
|----------|-------------|
| `VITE_PUBLIC_PATH` | Public base path |
| `VITE_ROUTER_HISTORY` | `hash` or `history` |
| `VITE_HIDE_HOME` | Hide the home page |
| `VITE_HTTP_TIMEOUT` | Request timeout in milliseconds. Default `60000`. `0` means no timeout |
| `VITE_BASE_URL` | API base URL |
| `VITE_PORT` | Dev server port |

### Platform configuration

The host serves `public/platform-config.json`:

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

`Layout` values `horizontal` and `mix` choose between a horizontal and a mixed layout. `Industry` selects one of [seven industry palettes](docs/05-layout-theme-and-runtime-config.md). It defaults to enterprise. Users can select light, dark or system mode.

## State

| Store | Responsibility |
|-------|---------------|
| `user` | Profile, login / logout, token refresh |
| `permission` | Menu tree, flattened routes, cached pages |
| `app` | Layout mode, sidebar, device and viewport |
| `multiTags` | Open pages |
| `settings` | Title, fixed header, hidden sidebar |

## Acknowledgments

This project is built on [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin). Thanks to [xiaoxian521](https://github.com/xiaoxian521) and the community.

## License

[MIT © 2020-present, pure-admin](./LICENSE)

import assert from "node:assert/strict";
import { test } from "node:test";
import { createMemoryHistory, createRouter } from "vue-router";
import { SubsystemRegistry } from "../core/subsystem/registry.ts";
import {
  registerLoginRoute,
  withoutLoginRoutes
} from "../src/app/router/login.ts";

function setup() {
  return createRouter({ history: createMemoryHistory(), routes: [] });
}

test("未声明登录路由时，当前布局提供登录页", async () => {
  const router = setup();
  const page = { name: "DefaultLogin" };
  registerLoginRoute(router, [], () => Promise.resolve(page));
  await router.push("/login");
  assert.equal(router.currentRoute.value.matched[0].components.default, page);
});

test("模块注册 /login 覆盖默认页，直达与按名称跳转都只加载定制页", async () => {
  const router = setup();
  const registry = new SubsystemRegistry();
  const page = { name: "CustomerLogin" };
  const loads = [];
  registry.register([
    {
      name: "customer",
      load: async () => ({ install: () => loads.push("install") }),
      routes: [
        {
          path: "/login",
          name: "Login",
          component: async () => {
            loads.push("page");
            return page;
          },
          meta: { title: "客户登录" }
        },
        { path: "/reports", name: "Reports", component: async () => ({}) }
      ]
    }
  ]);
  const routes = registerLoginRoute(router, registry.routes(), () =>
    assert.fail("默认页不应加载")
  );
  assert.deepEqual(
    routes.map(route => route.path),
    ["/reports"]
  );
  assert.deepEqual(loads, []);
  assert.equal(
    router.getRoutes().filter(route => route.path === "/login").length,
    1
  );
  await router.push("/login?account=add");
  const current = router.currentRoute.value;
  assert.equal(current.query.account, "add");
  assert.equal(current.matched.length, 1);
  assert.equal(current.matched[0].components.default, page);
  assert.equal(current.meta.noLayout, true);
  assert.equal(current.meta.showLink, false);
  assert.equal(current.meta.title, "客户登录");
  await router.replace({ name: "Login" });
  assert.deepEqual(loads, ["install", "page"]);
});

test("不同子系统的登录入口冲突时报告两个模块，不按顺序覆盖", () => {
  const registry = new SubsystemRegistry();
  assert.throws(
    () =>
      registry.register(
        ["one", "two"].map(name => ({
          name,
          routes: [{ path: "/login", component: async () => ({}) }]
        }))
      ),
    /\/login.*one.*two/
  );
});

test("缺少页面组件或错误占用 Login 名称时拒绝注册", () => {
  for (const route of [
    { path: "/login", redirect: "/other" },
    { path: "/other", name: "Login", component: async () => ({}) }
  ]) {
    assert.throws(() => registerLoginRoute(setup(), [route], {}), /登录路由/);
  }
});

test("嵌套路由和动态菜单都不能接管登录入口", () => {
  const login = { path: "/login", component: async () => ({}) };
  const routes = [{ path: "/system", children: [login, { path: "/dept" }] }];
  assert.throws(() => registerLoginRoute(setup(), routes, {}), /顶层/);
  assert.deepEqual(
    withoutLoginRoutes([...routes, { path: "/other", name: "Login" }]),
    [{ path: "/system", children: [{ path: "/dept" }] }]
  );
});

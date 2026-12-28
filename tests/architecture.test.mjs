import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { singleFlight } from "../core/auth/refresh.ts";
import { SubsystemRegistry } from "../core/subsystem/registry.ts";
import { selectExtensions } from "../ui/slots/extensions.ts";
import { defineLayout, requiredComponents } from "../ui/contracts/layout.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

test("核心和界面接口不依赖视觉实现，模块导入无环", () => {
  const files = ["core", "ui", "src", "layouts"]
    .flatMap(folder =>
      readdirSync(join(root, folder), { recursive: true }).map(name =>
        join(root, folder, name)
      )
    )
    .filter(file => /\.(ts|tsx|vue)$/.test(file) && !file.endsWith(".d.ts"));
  const graph = new Map();
  for (const file of files) {
    const source = readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, "");
    const path = relative(root, file).replaceAll("\\", "/");
    const imports = [];
    if (/^(ui|core)\//.test(path)) {
      assert.equal(extname(file), ".ts", path);
      assert.doesNotMatch(
        source,
        /(?:from|import)\s+["'][^"']*\.(?:vue|css|scss)["']/,
        path
      );
    }
    for (const [, spec] of source.matchAll(
      /(?:from\s+|import\s*\(?\s*)["']([^"']+)["']/g
    )) {
      assert.ok(
        !spec.startsWith("@bit-labs.cn/"),
        path + " 不能反向导入 " + spec
      );
      if (!spec.startsWith(".")) continue;
      const target = resolve(dirname(file), spec.split("?")[0]);
      const dep = relative(root, target).replaceAll("\\", "/");
      if (path.startsWith("core/"))
        assert.match(dep, /^core\//, path + " → " + dep);
      if (!path.startsWith("layouts/"))
        assert.doesNotMatch(dep, /^layouts\//, path + " → " + dep);
      if (path.startsWith("layouts/") && dep.startsWith("layouts/")) {
        assert.equal(path.split("/")[1], dep.split("/")[1]);
      }
      const next = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
        .map(ext => resolve(target + ext))
        .find(n => files.includes(n));
      if (next) imports.push(next);
    }
    graph.set(file, imports);
  }
  const seen = new Set();
  function visit(file, stack) {
    assert.ok(
      !stack.includes(file),
      [...stack, file].map(f => relative(root, f)).join(" → ")
    );
    if (seen.has(file)) return;
    seen.add(file);
    for (const entry of graph.get(file)) visit(entry, [...stack, file]);
  }
  for (const file of files) visit(file, []);
});

test("独立布局缺少按钮时报告具体组件，不加载默认布局", () => {
  const components = Object.fromEntries(
    requiredComponents.map(name => [name, {}])
  );
  delete components.OwlButton;
  assert.throws(
    () => defineLayout({ name: "test", components }),
    /test.*OwlButton/
  );
});

test("同账号并发刷新共享结果，失败后可以重试，账号间不共享", async () => {
  const once = singleFlight();
  let calls = 0;
  const fail = async () => {
    calls++;
    throw Error("expired");
  };
  const results = await Promise.allSettled([
    once("A", fail),
    once("A", fail),
    once("B", fail)
  ]);
  assert.equal(calls, 2);
  assert.ok(results.every(r => r.status === "rejected"));
  assert.equal(await once("A", async () => "ok"), "ok");
});

test("多模块插槽按稳定顺序展示，隐藏和权限先于加载，替换不改变原声明", () => {
  const items = ["b", "a", "c", "d"].map(key => ({
    slot: "header.actions",
    key,
    load: () => key
  }));
  items[3].permission = "private";
  const select = policy =>
    selectExtensions(items, "header.actions", policy, () => false);
  assert.deepEqual(
    select({}).map(i => i.key),
    ["a", "b", "c"]
  );
  const result = select({
    b: { order: -1 },
    a: { hidden: true },
    c: { load: () => "new" }
  });
  assert.deepEqual(
    result.map(i => i.load()),
    ["b", "new"]
  );
  assert.equal(items[2].load(), "c");
});

test("动态菜单和匿名直达路由共用一次初始化，失败后只重试当前模块", async () => {
  let installs = 0;
  const registry = new SubsystemRegistry();
  const view = async () => "view";
  registry.register([
    {
      name: "workorder",
      routes: [{ name: "submit", path: "/submit", component: view }],
      viewModules: { "./views/list/index.vue": view },
      load: async () => ({
        install() {
          if (++installs === 1) throw Error("offline");
        }
      })
    }
  ]);
  registry.prepare({ config: { globalProperties: {} } });
  assert.equal(installs, 0);
  const submit = registry.routes()[0].component;
  const list = registry.viewModules()["/workorder/list/index.vue"];
  await assert.rejects(submit, /offline/);
  assert.deepEqual(await Promise.all([submit(), list(), list()]), [
    "view",
    "view",
    "view"
  ]);
  assert.equal(installs, 2);
  assert.throws(
    () => registry.register([{ name: "a" }, { name: "a" }]),
    /重复/
  );
  assert.throws(
    () =>
      registry.register(
        ["a", "b"].map(name => ({ name, routes: [{ path: "/same" }] }))
      ),
    /same.*a.*b/
  );
  assert.equal(registry.routes()[0].component, submit);
});

test("并发提交只执行一次，关闭另一弹窗不影响当前表单", async () => {
  const { DialogService } = await import("../ui/dialog/service.ts");
  const service = new DialogService();
  let submissions = 0;
  let release;
  const wait = new Promise(resolve => {
    release = resolve;
  });
  service.open({ title: "a", closeDelay: 0 });
  service.open({
    title: "b",
    beforeSure: async done => {
      submissions++;
      await wait;
      done();
    }
  });
  const [a, b] = service.dialogs.value;
  const first = service.confirm(b);
  await service.confirm(b);
  assert.equal(submissions, 1);
  service.cancel(a);
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(service.dialogs.value[0], b);
  release();
  await first;
  assert.equal(b.visible, false);
  assert.equal(b.closeOnPressEscape, false);
  assert.equal(b.closeOnClickModal, false);
  assert.equal(b.appendToBody, true);
});

test("表单校验未通过或请求失败时允许再次提交，保留弹窗内容", async () => {
  const { DialogService } = await import("../ui/dialog/service.ts");
  const service = new DialogService();
  let attempt = 0;
  service.open({
    title: "保存",
    closeDelay: 0,
    beforeSure: done => Promise.resolve().then(() => {
      attempt++;
      if (attempt === 1) return;
      if (attempt === 2) throw new Error("保存失败");
      done();
    })
  });
  const [dialog] = service.dialogs.value;
  const validation = service.confirm(dialog);
  assert.equal(service.isSubmitting(dialog), true);
  await validation;
  assert.equal(service.isSubmitting(dialog), false);
  assert.equal(dialog.visible, true);
  await assert.rejects(service.confirm(dialog), /保存失败/);
  assert.equal(service.isSubmitting(dialog), false);
  assert.equal(dialog.visible, true);
  await service.confirm(dialog);
  assert.equal(dialog.visible, false);
});

test("匿名访问仅适用于名称与路径同时匹配的公开独立页", () => {
  const registry = new SubsystemRegistry();
  registry.register([
    {
      name: "portal",
      routes: [
        {
          path: "/submit",
          name: "Submit",
          meta: { anonymous: true, noLayout: true }
        },
        { path: "/private", name: "Private", meta: { noLayout: true } }
      ]
    }
  ]);
  assert.equal(registry.isPublicRoute("/submit", "Submit"), true);
  assert.equal(registry.isPublicRoute("/submit", "Other"), false);
  assert.equal(registry.isPublicRoute("/private", "Private"), false);
});

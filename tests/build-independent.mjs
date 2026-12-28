// 在仅包含框架逻辑的副本中编译真实部门页，禁止解析默认布局。
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(join(root, "builder/package.json"));
const { build } = await import("vite");
const isolated = mkdtempSync(join(root, "node_modules/.owl-test-"));
for (const name of ["core", "ui", "src", "locales"]) {
  cpSync(join(root, name), join(isolated, name), { recursive: true });
}
const admin = join(root, "../owl-admin/frontend/admin");
const exports = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8")
).exports;
const alias = Object.entries(exports)
  .filter(([key]) => !key.startsWith("./layouts/"))
  .map(([key, target]) => ({
    find: "@bit-labs.cn/owl-ui" + key.slice(1),
    replacement: join(isolated, target)
  }))
  .sort((a, b) => b.find.length - a.find.length);
alias.unshift({
  find: "@bit-labs.cn/owl-admin-ui",
  replacement: join(admin, "src")
});

await build({
  configFile: false,
  root: join(root, "tests/independent"),
  envDir: admin,
  publicDir: join(admin, "public"),
  plugins: [
    require("@vitejs/plugin-vue")(),
    require("@vitejs/plugin-vue-jsx")(),
    require("@intlify/unplugin-vue-i18n/vite")({
      include: [isolated.replaceAll("\\", "/") + "/locales/**"]
    }),
    {
      name: "forbid-default-layout",
      load(id) {
        if (id.replaceAll("\\", "/").includes("/layouts/default/"))
          throw Error("意外依赖默认布局 " + id);
      }
    }
  ],
  resolve: { alias, dedupe: ["vue", "vue-router"] },
  build: { minify: false, target: "es2022", outDir: join(isolated, "dist") }
});
console.log("ISOLATED_OUTPUT=" + join(isolated, "dist"));

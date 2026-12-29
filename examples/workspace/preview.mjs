// 将同一套工作台外框打包成离线演示，示例数据不会进入正式入口。
import { build } from "vite";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join, resolve, dirname } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
const root = fileURLToPath(new URL("./", import.meta.url));
const require = createRequire(join(root, "../../builder/package.json"));
const result = await build({
  configFile: false,
  root,
  plugins: [require("@vitejs/plugin-vue")()],
  build: {
    write: false,
    lib: { entry: join(root, "preview.ts"), formats: ["iife"], name: "WorkspacePreview" },
    cssCodeSplit: false,
    minify: "esbuild"
  }
});
const files = (Array.isArray(result) ? result[0] : result).output;
const js = files.find(f => f.type === "chunk").code;
const css = files.find(f => f.fileName.endsWith(".css")).source;
const output = resolve(process.argv[2] || join(root, "../../dist/workspace.html"));
mkdirSync(dirname(output), { recursive: true });
writeFileSync(
  output,
  `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Workspace · Owl Admin 布局预览</title><style>${css}</style>
</head><body><div id="app"></div><script>${js.replaceAll("</script>", "<\\/script>")}</script></body></html>`
);
console.log(output);

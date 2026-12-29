// 仅供单独打开 workspace.html 的开发会话使用。由启动器指定项目根目录。
import { createOwlApp } from "../src";
import workspace from "../layouts/workspace";

async function start() {
  const root = import.meta.env.VITE_APP_PROJECT_ROOT;
  if (!root) throw new Error("缺少项目根目录");
  const { default: subsystems } = await import(/* @vite-ignore */ `/@fs/${root}/workspace.ts`);
  const app = await createOwlApp({ layout: workspace, tabAccounts: true, subsystems });
  app.mount("#app");
}

start().catch(error => {
  console.error(error);
  document.getElementById("app")!.textContent = "无法加载工作台，请检查项目的 workspace.ts 入口。";
});

import { createOwlApp } from "@bit-labs.cn/owl-ui";
import workspace from "@bit-labs.cn/owl-ui/layouts/workspace";
import admin from "@bit-labs.cn/owl-admin-ui";
import sms from "@bit-labs.cn/owl-sms-ui";

// 与 owl-admin 的宿主入口并列，构建时显式选择工作台布局。
createOwlApp({ layout: workspace, tabAccounts: true, subsystems: [admin, sms] }).then(app =>
  app.mount("#app")
);

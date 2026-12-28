import { defineSubsystem } from "@bit-labs.cn/owl-ui";

export const departments = defineSubsystem({
  name: "admin",
  viewModulesPathPrefix: "/system",
  viewModules: {
    "./views/dept/index.vue": () =>
      import("@bit-labs.cn/owl-admin-ui/views/dept/index.vue")
  }
});

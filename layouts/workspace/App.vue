<template>
  <el-config-provider :locale="currentLocale">
    <router-view />
    <OwlDialogHost />
  </el-config-provider>
</template>

<script lang="ts">
import { defineComponent, inject, provide } from "vue";
import { loginDestination } from "../../ui/composables/accounts";
import { home } from "./shell/navigation";
import { ElConfigProvider } from "element-plus";

import en from "element-plus/es/locale/lang/en";
import zhCn from "element-plus/es/locale/lang/zh-cn";

export default defineComponent({
  name: "WorkspaceApp",
  setup() {
    const destination = inject(loginDestination)!;
    provide(loginDestination, async () => {
      const path = await destination();
      return path === "/unauthorized" ? path : home;
    });
  },
  components: {
    [ElConfigProvider.name]: ElConfigProvider
  },
  computed: {
    currentLocale() {
      return this.$storage.locale?.locale === "zh" ? zhCn : en;
    }
  }
});
</script>

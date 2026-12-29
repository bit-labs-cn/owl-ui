<script setup lang="ts">
import StatusPage from "../StatusPage.vue";
defineOptions({ name: "404" });
</script>
<template>
  <StatusPage
    symbol="file"
    code="404"
    title="没有找到这个页面"
    description="请检查地址，或返回首页从菜单重新进入。"
  />
</template>

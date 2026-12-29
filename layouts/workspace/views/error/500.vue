<script setup lang="ts">
import StatusPage from "../StatusPage.vue";
defineOptions({ name: "500" });
</script>
<template>
  <StatusPage
    symbol="server"
    code="500"
    title="服务暂时不可用"
    description="请稍后重试。如果问题持续存在，请联系管理员。"
  />
</template>

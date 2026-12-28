<script setup lang="ts">
import StatusPage from "../StatusPage.vue";
defineOptions({ name: "403" });
</script>
<template>
  <StatusPage
    symbol="lock"
    code="403"
    title="暂无访问权限"
    description="请联系管理员开通当前页面的访问权限。"
  />
</template>

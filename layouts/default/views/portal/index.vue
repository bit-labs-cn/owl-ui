<script setup lang="ts">
import StatusPage from "../StatusPage.vue";
defineOptions({ name: "SubAppPortal" });
</script>
<template>
  <StatusPage
    symbol="apps"
    title="尚未配置系统门户"
    description="请联系管理员配置系统切换页面。"
    standalone
    ><OwlButton intent="back" @click="$router.back()">返回上一页</OwlButton></StatusPage
  >
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { useUserStoreHook } from "../../../../core/auth/session";
import StatusPage from "../StatusPage.vue";

defineOptions({
  name: "Unauthorized"
});

const router = useRouter();

const goHome = () => {
  router.push("/");
};

const relogin = () => {
  useUserStoreHook().logOut();
};
</script>

<template>
  <StatusPage
    standalone
    symbol="lock"
    title="系统未授权"
    description="当前账号没有访问此系统的权限。请切换账号或联系管理员开通权限。"
  >
    <OwlButton intent="home" @click="goHome">返回首页</OwlButton>
    <OwlButton intent="login" type="primary" @click="relogin">重新登录</OwlButton>
  </StatusPage>
</template>

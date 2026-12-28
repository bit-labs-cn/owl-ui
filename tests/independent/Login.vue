<script setup lang="ts">
import { reactive } from "vue";
import { userAPI, getDeviceId } from "@bit-labs.cn/owl-ui/core";
import { useAccountLogin } from "@bit-labs.cn/owl-ui/ui";

const ruleForm = reactive({ username: "", password: "" });
const { finishLogin } = useAccountLogin();
async function submitLogin() {
  const result = await userAPI.login({ ...ruleForm, deviceId: getDeviceId() });
  if (result.data.accessToken) await finishLogin(result.data.accessToken);
}
</script>
<template>
  <form @submit.prevent="submitLogin()">
    <input v-model="ruleForm.username" placeholder="账号" />
    <input v-model="ruleForm.password" type="password" placeholder="密码" />
    <button class="login-submit-btn">登录</button>
  </form>
</template>

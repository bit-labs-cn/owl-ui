<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { message } from "../../../../../ui/feedback/message";
import {
  userAPI,
  type LoginCaptchaAnswer,
  type OAuthPendingView
} from "../../../../../core/api/user";
import CaptchaDialog from "./CaptchaDialog.vue";

defineOptions({
  name: "OAuthPendingPanel"
});

const props = defineProps<{
  pendingToken: string;
  rememberMe?: boolean;
}>();

const emit = defineEmits<{
  success: [accessToken: string];
  cancel: [];
}>();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^1[3-9]\d{9}$/;

const loadingPage = ref(true);
const pageErr = ref("");
const pending = ref<OAuthPendingView | null>(null);

const choice = ref<"bind" | "new">("bind");
const bindMethod = ref<"code" | "password">("code");
const account = ref("");
const code = ref("");
const password = ref("");
const ackNew = ref(false);

const submitting = ref(false);
const sending = ref(false);
const countdown = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

const captchaVisible = ref(false);
const captchaType = ref("slide");
const captchaDialogRef = ref<InstanceType<typeof CaptchaDialog>>();

const matchNotice = computed(() => {
  if (!pending.value?.matchedBy) return "";
  if (pending.value.matchedBy === "phone") {
    return `检测到系统内存在相同手机号的账号（${pending.value.matchedHint}），推荐直接验证绑定。`;
  }
  if (pending.value.matchedBy === "email") {
    return `检测到系统内存在相同邮箱的账号（${pending.value.matchedHint}），推荐直接验证绑定。`;
  }
  if (pending.value.matchedBy === "username") {
    return "检测到系统内存在相似用户名的已有账号，如是你本人账号请输入手机号或邮箱验证绑定。";
  }
  return "";
});

const startCountdown = () => {
  countdown.value = 60;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  }, 1000);
};

const loadPending = async () => {
  loadingPage.value = true;
  pageErr.value = "";
  pending.value = null;
  if (!props.pendingToken) {
    pageErr.value = "缺少授权会话凭证，请返回重新发起第三方登录。";
    loadingPage.value = false;
    return;
  }
  try {
    const res = await userAPI.getOAuthPending(props.pendingToken);
    if (res?.success && res.data) {
      pending.value = res.data;
      if (res.data.prefillAccount) {
        account.value = res.data.prefillAccount;
      }
      if (res.data.matchedBy === "username") {
        bindMethod.value = "password";
      }
    } else {
      pageErr.value = res?.msg || "授权会话已过期，请返回重新登录。";
    }
  } catch (e: unknown) {
    pageErr.value =
      e instanceof Error ? e.message : "授权会话已过期，请返回重新登录。";
  } finally {
    loadingPage.value = false;
  }
};

const loadCaptchaConfig = async () => {
  try {
    const res = await userAPI.getCaptchaConfig();
    if (res?.success && res.data?.type) {
      captchaType.value = res.data.type;
    }
  } catch {
    // 忽略配置拉取失败，回退默认滑块
  }
};

const onSendBindCode = () => {
  if (countdown.value > 0 || sending.value) return;
  const v = account.value.trim();
  if (!(PHONE_RE.test(v) || EMAIL_RE.test(v))) {
    message("请先填写有效的手机号或邮箱", { type: "warning" });
    return;
  }
  captchaVisible.value = true;
};

const onCaptchaConfirm = async (answer: LoginCaptchaAnswer) => {
  sending.value = true;
  try {
    const res = await userAPI.sendOAuthBindCode({
      pendingToken: props.pendingToken,
      account: account.value.trim(),
      captcha: answer
    });
    if (res?.success) {
      captchaVisible.value = false;
      message("验证码已发送，请注意查收", { type: "success" });
      startCountdown();
    } else {
      message(res?.msg || "发送验证码失败", { type: "error" });
      await captchaDialogRef.value?.refresh?.();
    }
  } catch (e: unknown) {
    message(e instanceof Error ? e.message : "发送验证码失败", {
      type: "error"
    });
    await captchaDialogRef.value?.refresh?.();
  } finally {
    sending.value = false;
  }
};

const onBindSubmit = async () => {
  const acct = account.value.trim();
  if (!acct) {
    message("请输入账号信息", { type: "warning" });
    return;
  }
  if (bindMethod.value === "code") {
    if (!(PHONE_RE.test(acct) || EMAIL_RE.test(acct))) {
      message("验证码绑定请输入有效的手机号或邮箱", { type: "warning" });
      return;
    }
    if (!/^\d{6}$/.test(code.value.trim())) {
      message("请输入 6 位数字验证码", { type: "warning" });
      return;
    }
  } else if (password.value.length < 6) {
    message("请输入至少 6 位登录密码", { type: "warning" });
    return;
  }

  submitting.value = true;
  try {
    const res = await userAPI.bindOAuthPending({
      pendingToken: props.pendingToken,
      account: acct,
      method: bindMethod.value,
      code: code.value.trim(),
      password: password.value,
      rememberMe: Boolean(props.rememberMe)
    });
    if (res?.success && res.data?.accessToken) {
      message("绑定成功！正在登录管理后台…", { type: "success" });
      emit("success", res.data.accessToken);
    } else {
      message(res?.msg || "验证失败，请核对账号或凭证", { type: "error" });
    }
  } catch (e: unknown) {
    message(e instanceof Error ? e.message : "绑定失败，请稍后重试", {
      type: "error"
    });
  } finally {
    submitting.value = false;
  }
};

const onCreateNew = async () => {
  if (!ackNew.value || submitting.value) return;
  submitting.value = true;
  try {
    const res = await userAPI.createOAuthPending({
      pendingToken: props.pendingToken,
      rememberMe: Boolean(props.rememberMe)
    });
    if (res?.success && res.data?.accessToken) {
      message("已创建独立账号，正在为你登录…", { type: "success" });
      emit("success", res.data.accessToken);
    } else {
      message(res?.msg || "创建账号失败", { type: "error" });
    }
  } catch (e: unknown) {
    message(e instanceof Error ? e.message : "创建账号失败，请稍后重试", {
      type: "error"
    });
  } finally {
    submitting.value = false;
  }
};

watch(
  () => props.pendingToken,
  () => {
    void loadPending();
  }
);

onMounted(() => {
  void loadCaptchaConfig();
  void loadPending();
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div class="oauth-pending-panel">
    <div class="oauth-pending-panel__header">
      <div>
        <h2 class="oauth-pending-panel__title">关联或创建账号</h2>
        <p class="oauth-pending-panel__sub">
          已完成第三方授权，请选择关联已有后台账号或新建账号
        </p>
      </div>
      <OwlButton intent="back" link type="primary" @click="emit('cancel')"
        >返回登录</OwlButton>
    </div>

    <div v-if="loadingPage" class="oauth-pending-panel__loading">
      正在读取第三方授权信息…
    </div>

    <div v-else-if="pageErr" class="oauth-pending-panel__error">
      <el-alert type="warning" :closable="false" :title="pageErr" show-icon />
      <OwlButton intent="back" class="w-full mt-4" size="large" @click="emit('cancel')">
        返回重新登录
      </OwlButton>
    </div>

    <template v-else-if="pending">
      <div class="oauth-pending-card">
        <div class="oauth-pending-card__badge">
          {{ pending.providerName || pending.provider }}
        </div>
        <div class="oauth-pending-card__meta">
          <div class="oauth-pending-card__name">
            {{ pending.nickname || "第三方用户" }}
          </div>
          <div class="oauth-pending-card__contact">
            <span v-if="pending.email">{{ pending.email }}</span>
            <span v-if="pending.email && pending.phone"> · </span>
            <span v-if="pending.phone">{{ pending.phone }}</span>
            <span v-if="!pending.email && !pending.phone"
              >未返回邮箱或手机号</span
            >
          </div>
        </div>
      </div>

      <el-alert
        v-if="matchNotice"
        class="mb-4"
        type="info"
        :closable="false"
        :title="matchNotice"
        show-icon
      />

      <el-segmented
        v-model="choice"
        class="w-full mb-4"
        size="large"
        :options="[
          { label: '绑定已有账号', value: 'bind' },
          { label: '不绑定，创建新账号', value: 'new' }
        ]"
      />

      <div v-if="choice === 'bind'" class="oauth-pending-form">
        <div class="oauth-pending-methods">
          <el-radio-group v-model="bindMethod" size="small">
            <el-radio-button value="code">验证码绑定</el-radio-button>
            <el-radio-button value="password">密码绑定</el-radio-button>
          </el-radio-group>
        </div>

        <el-form
          label-position="top"
          size="large"
          @submit.prevent="onBindSubmit"
        >
          <el-form-item
            :label="
              bindMethod === 'code' ? '手机号 / 邮箱' : '用户名 / 邮箱 / 手机号'
            "
          >
            <el-input
              v-model="account"
              clearable
              :placeholder="
                bindMethod === 'code'
                  ? '请输入已注册的手机号或邮箱'
                  : '请输入已有账号的用户名、邮箱或手机号'
              "
            />
          </el-form-item>

          <el-form-item v-if="bindMethod === 'code'" label="验证码">
            <div class="oauth-pending-code-row">
              <el-input
                v-model="code"
                maxlength="6"
                placeholder="请输入 6 位验证码"
              />
              <OwlButton
                intent="notify"
                :disabled="countdown > 0 || sending"
                :loading="sending"
                @click="onSendBindCode"
              >
                {{ countdown > 0 ? `${countdown}s 后重发` : "获取验证码" }}
              </OwlButton>
            </div>
          </el-form-item>

          <el-form-item v-else label="登录密码">
            <el-input
              v-model="password"
              type="password"
              show-password
              placeholder="请输入已有账号的登录密码"
            />
          </el-form-item>

          <OwlButton
            intent="login"
            class="w-full"
            type="primary"
            size="large"
            :loading="submitting"
            @click="onBindSubmit"
          >
            验证并绑定账号
          </OwlButton>
        </el-form>
      </div>

      <div v-else class="oauth-pending-new">
        <div class="oauth-pending-new__summary">
          <p>
            系统将使用
            <strong>{{ pending.providerName || pending.provider }}</strong>
            提供的资料（昵称：<strong>{{
              pending.nickname || "新用户"
            }}</strong>
            <template v-if="pending.email"
              >，邮箱：{{ pending.email }}</template
            >
            <template v-if="pending.phone"
              >，手机：{{ pending.phone }}</template
            >
            ）为你快速创建一个全新的系统账号并自动关联。
          </p>
        </div>
        <el-checkbox v-model="ackNew" class="mb-4">
          我确认不绑定已有账号，直接创建新账号并登录
        </el-checkbox>
        <OwlButton
          intent="login"
          class="w-full"
          type="primary"
          size="large"
          :disabled="!ackNew"
          :loading="submitting"
          @click="onCreateNew"
        >
          确认创建新账号并登录
        </OwlButton>
      </div>
    </template>

    <CaptchaDialog
      ref="captchaDialogRef"
      v-model:visible="captchaVisible"
      :captcha-type="captchaType"
      @confirm="onCaptchaConfirm"
    />
  </div>
</template>

<style lang="scss" scoped>
.oauth-pending-panel {
  width: 100%;
  text-align: left;
}

.oauth-pending-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.oauth-pending-panel__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.oauth-pending-panel__sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.oauth-pending-panel__loading {
  padding: 36px 16px;
  text-align: center;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.oauth-pending-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: var(--owl-heading);
  border: 1px solid var(--owl-line);
}

.oauth-pending-card__badge {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-color-primary);
  background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
}

.oauth-pending-card__meta {
  min-width: 0;
}

.oauth-pending-card__name {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.oauth-pending-card__contact {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.oauth-pending-methods {
  margin-bottom: 14px;
}

.oauth-pending-code-row {
  display: flex;
  width: 100%;
  gap: 8px;
}

.oauth-pending-new__summary {
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: var(--owl-heading);
  border: 1px solid var(--owl-line);
  font-size: 13px;
  line-height: 1.6;
  color: var(--el-text-color-primary);
}
</style>

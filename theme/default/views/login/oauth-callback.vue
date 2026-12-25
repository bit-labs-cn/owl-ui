<script setup lang="ts">
import { useAccountLogin } from "./utils/accounts";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { message } from "@bit-labs.cn/owl-ui/utils/message";
import { siteTitle } from "@bit-labs.cn/owl-ui/config/siteBrand";
import {
  userAPI,
  type LoginCaptchaAnswer,
  type UserResult,
  type UserTenantOption,
  type OAuthPendingView
} from "@bit-labs.cn/owl-ui/api/user";
import CaptchaDialog from "./components/CaptchaDialog.vue";
import Github from "@iconify-icons/ri/github-fill";
import Google from "@iconify-icons/ri/google-fill";
import Gitee from "@iconify-icons/ri/git-branch-fill";
import ShieldCheck from "@iconify-icons/ri/shield-check-line";
import ArrowLeft from "@iconify-icons/ri/arrow-left-line";

defineOptions({ name: "OAuthCallback" });

const route = useRoute();
const router = useRouter();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^1[3-9]\d{9}$/;

const pendingToken = computed(() =>
  typeof route.query.pending_token === "string"
    ? route.query.pending_token.trim()
    : ""
);
const rememberMe = computed(() => route.query.remember === "1");
const brandName = computed(() => siteTitle() || "统一管理平台");

const loadingPage = ref(true);
const pageErr = ref("");
const pending = ref<OAuthPendingView | null>(null);

const choice = ref<"bind" | "new">("bind");
const bindMethod = ref<"code" | "password">("code");
const codeChannel = ref<"email" | "phone">("email");
const account = ref("");
const code = ref("");
const password = ref("");
const ackNew = ref(false);

const submitting = ref(false);
const mfaTicket = ref("");
const mfaCode = ref("");
const tenantTicket = ref("");
const tenants = ref<UserTenantOption[]>([]);
const tenantCode = ref("");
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

const providerIcon = (provider: string) => {
  if (provider === "github") return Github;
  if (provider === "google") return Google;
  if (provider === "gitee") return Gitee;
  return null;
};

const { finishLogin: finishAuth } = useAccountLogin();

const continueLogin = async (res: UserResult, fallback: string) => {
  const data = res?.success && res.data;
  if (data && data.mfaRequired && data.mfaTicket) {
    password.value = "";
    code.value = "";
    mfaTicket.value = data.mfaTicket;
    mfaCode.value = "";
  } else if (data && data.tenantRequired && data.tenantTicket) {
    mfaTicket.value = "";
    mfaCode.value = "";
    tenantTicket.value = data.tenantTicket;
    tenants.value = data.tenants ?? [];
    tenantCode.value = tenants.value[0]?.code ?? "";
  } else if (data && data.accessToken) {
    await finishAuth(data.accessToken);
  } else {
    message(res?.msg || fallback, { type: "error" });
  }
};

const onChallenge = async () => {
  if (submitting.value) return;
  submitting.value = true;
  try {
    const res = mfaTicket.value
      ? await userAPI.verifyMFA(mfaTicket.value, mfaCode.value.trim())
      : await userAPI.selectTenant(tenantTicket.value, tenantCode.value);
    await continueLogin(res, "验证失败，请重试");
  } catch (error) {
    message(error instanceof Error ? error.message : "登录失败，请重试", {
      type: "error"
    });
  } finally {
    submitting.value = false;
  }
};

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
  if (!pendingToken.value) {
    pageErr.value = "缺少授权会话凭证，请返回重新发起第三方登录。";
    loadingPage.value = false;
    return;
  }
  try {
    const res = await userAPI.getOAuthPending(pendingToken.value);
    if (res?.success && res.data) {
      pending.value = res.data;
      if (
        res.data.matchedBy === "phone" ||
        (!res.data.hasMatchedEmail && res.data.hasMatchedPhone)
      ) {
        codeChannel.value = "phone";
      } else {
        codeChannel.value = "email";
      }
      if (res.data.prefillAccount) {
        account.value = res.data.prefillAccount;
      } else if (codeChannel.value === "email" && res.data.email) {
        account.value = res.data.email;
      } else if (codeChannel.value === "phone" && res.data.phone) {
        account.value = res.data.phone;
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
    // 忽略配置拉取失败
  }
};

const onSelectChannel = (ch: "email" | "phone") => {
  codeChannel.value = ch;
  if (ch === "email" && pending.value?.email) {
    account.value = pending.value.email;
  } else if (ch === "phone" && pending.value?.phone) {
    account.value = pending.value.phone;
  } else if (ch === "email" && PHONE_RE.test(account.value.trim())) {
    account.value = "";
  } else if (ch === "phone" && EMAIL_RE.test(account.value.trim())) {
    account.value = "";
  }
};

const onSendBindCode = () => {
  if (countdown.value > 0 || sending.value) return;
  const v = account.value.trim();
  const ok = codeChannel.value === "phone" ? PHONE_RE.test(v) : EMAIL_RE.test(v);
  if (!ok) {
    message(
      codeChannel.value === "phone"
        ? "请先填写有效的手机号码"
        : "请先填写有效的邮箱地址",
      { type: "warning" }
    );
    return;
  }
  captchaVisible.value = true;
};

const onCaptchaConfirm = async (answer: LoginCaptchaAnswer) => {
  sending.value = true;
  try {
    const res = await userAPI.sendOAuthBindCode({
      pendingToken: pendingToken.value,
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
    const ok =
      codeChannel.value === "phone" ? PHONE_RE.test(acct) : EMAIL_RE.test(acct);
    if (!ok) {
      message(
        codeChannel.value === "phone"
          ? "请输入有效的手机号码"
          : "请输入有效的邮箱地址",
        { type: "warning" }
      );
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
      pendingToken: pendingToken.value,
      account: acct,
      method: bindMethod.value,
      code: code.value.trim(),
      password: password.value,
      rememberMe: rememberMe.value
    });
    await continueLogin(res, "验证失败，请核对账号或凭证");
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
      pendingToken: pendingToken.value,
      rememberMe: rememberMe.value
    });
    await continueLogin(res, "创建账号失败");
  } catch (e: unknown) {
    message(e instanceof Error ? e.message : "创建账号失败，请稍后重试", {
      type: "error"
    });
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  void loadCaptchaConfig();
  void loadPending();
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div class="oauth-shell">
    <aside class="oauth-brand">
      <div class="oauth-brand__glow" />
      <div class="oauth-brand__inner">
        <div class="oauth-brand__pill">
          <IconifyIconOffline :icon="ShieldCheck" />
          <span>统一身份认证与账号关联</span>
        </div>
        <h1 class="oauth-brand__title">
          一次授权<br />打通全平台账号
        </h1>
        <p class="oauth-brand__desc">
          将第三方身份与你的 {{ brandName }} 账号安全关联，或直接基于第三方资料快速生成独立账号。
        </p>

        <ul class="oauth-brand__list">
          <li>智能匹配已有手机号、邮箱与用户名</li>
          <li>支持短信 / 邮箱验证码或密码双重校验绑定</li>
          <li>随时可在右上角「个人中心」管理或解绑</li>
        </ul>

        <div class="oauth-brand__stats">
          <div class="stat-box">
            <strong>OAuth 2.0</strong>
            <span>标准授权协议</span>
          </div>
          <div class="stat-box">
            <strong>多端互通</strong>
            <span>一次关联全端可用</span>
          </div>
        </div>
      </div>
    </aside>

    <main class="oauth-main">
      <div class="oauth-card">
        <div class="oauth-topbar">
          <span class="oauth-topbar__brand">{{ brandName }}</span>
          <button
            type="button"
            class="oauth-back-btn"
            @click="router.replace('/login')"
          >
            <IconifyIconOffline :icon="ArrowLeft" />
            <span>返回登录</span>
          </button>
        </div>

        <div v-if="loadingPage" class="oauth-state-box">
          正在读取第三方授权信息…
        </div>

        <div v-else-if="pageErr" class="oauth-state-box is-error">
          <el-alert type="warning" :closable="false" :title="pageErr" show-icon />
          <el-button
            class="w-full mt-5"
            type="primary"
            size="large"
            @click="router.replace('/login')"
          >
            返回重新登录
          </el-button>
        </div>

        <form v-else-if="mfaTicket || tenantTicket" @submit.prevent="onChallenge">
          <h2 class="oauth-heading">{{ mfaTicket ? "双因素验证" : "选择租户" }}</h2>
          <el-input
            v-if="mfaTicket"
            v-model="mfaCode"
            autocomplete="one-time-code"
            placeholder="请输入动态码或恢复码"
            size="large"
          />
          <el-select v-else v-model="tenantCode" size="large" class="w-full">
            <el-option
              v-for="tenant in tenants"
              :key="tenant.code"
              :label="tenant.name"
              :value="tenant.code"
            />
          </el-select>
          <el-button
            class="w-full mt-5"
            type="primary"
            native-type="submit"
            size="large"
            :loading="submitting"
            :disabled="mfaTicket ? !mfaCode.trim() : !tenantCode"
          >
            继续登录
          </el-button>
        </form>

        <template v-else-if="pending">
          <h2 class="oauth-heading">关联已有账号或新建账号</h2>
          <p class="oauth-sub">
            已完成 {{ pending.providerName || pending.provider }} 授权，请选择下一步操作
          </p>

          <div class="oauth-profile-card">
            <div class="oauth-profile-card__avatar" :class="'is-' + pending.provider">
              <IconifyIconOffline
                v-if="providerIcon(pending.provider)"
                :icon="providerIcon(pending.provider)"
              />
              <span v-else>{{ (pending.providerName || pending.provider).slice(0, 1) }}</span>
            </div>
            <div class="oauth-profile-card__info">
              <div class="oauth-profile-card__name">
                {{ pending.nickname || "第三方用户" }}
                <span class="oauth-profile-card__tag">
                  {{ pending.providerName || pending.provider }}
                </span>
              </div>
              <div class="oauth-profile-card__meta">
                <span v-if="pending.email">{{ pending.email }}</span>
                <span v-if="pending.email && pending.phone"> · </span>
                <span v-if="pending.phone">{{ pending.phone }}</span>
                <span v-if="!pending.email && !pending.phone">未提供公开邮箱或手机号</span>
              </div>
            </div>
            <span class="oauth-profile-card__ok">已授权</span>
          </div>

          <div v-if="matchNotice" class="oauth-match-tip">
            {{ matchNotice }}
          </div>

          <div class="oauth-switch">
            <button
              type="button"
              class="oauth-switch__btn"
              :class="{ 'is-active': choice === 'bind' }"
              @click="choice = 'bind'"
            >
              绑定已有账号
            </button>
            <button
              type="button"
              class="oauth-switch__btn"
              :class="{ 'is-active': choice === 'new' }"
              @click="choice = 'new'"
            >
              不绑定，创建新账号
            </button>
          </div>

          <div v-if="choice === 'bind'" class="oauth-pane">
            <div class="oauth-method-pills">
              <button
                type="button"
                class="method-pill"
                :class="{ 'is-active': bindMethod === 'code' }"
                @click="bindMethod = 'code'"
              >
                验证码绑定
              </button>
              <button
                type="button"
                class="method-pill"
                :class="{ 'is-active': bindMethod === 'password' }"
                @click="bindMethod = 'password'"
              >
                密码绑定
              </button>
            </div>

            <div v-if="bindMethod === 'code'" class="oauth-channel-pills">
              <button
                type="button"
                class="channel-pill"
                :class="{ 'is-active': codeChannel === 'email' }"
                @click="onSelectChannel('email')"
              >
                邮箱验证码
                <span v-if="pending.matchedEmailHint" class="channel-pill__hint">
                  {{ pending.matchedEmailHint }}
                </span>
              </button>
              <button
                type="button"
                class="channel-pill"
                :class="{ 'is-active': codeChannel === 'phone' }"
                @click="onSelectChannel('phone')"
              >
                手机验证码
                <span v-if="pending.matchedPhoneHint" class="channel-pill__hint">
                  {{ pending.matchedPhoneHint }}
                </span>
              </button>
            </div>

            <el-form label-position="top" size="large" @submit.prevent="onBindSubmit">
              <el-form-item
                :label="
                  bindMethod === 'password'
                    ? '用户名 / 邮箱 / 手机号'
                    : codeChannel === 'phone'
                      ? '手机号码'
                      : '邮箱地址'
                "
              >
                <el-input
                  v-model="account"
                  clearable
                  :placeholder="
                    bindMethod === 'password'
                      ? '请输入已有账号的用户名、邮箱或手机号'
                      : codeChannel === 'phone'
                        ? '请输入已注册的手机号码'
                        : '请输入已注册的邮箱地址'
                  "
                />
              </el-form-item>

              <el-form-item v-if="bindMethod === 'code'" label="验证码">
                <div class="oauth-code-row">
                  <el-input
                    v-model="code"
                    maxlength="6"
                    placeholder="请输入 6 位数字验证码"
                  />
                  <el-button
                    class="oauth-send-btn"
                    :disabled="countdown > 0 || sending"
                    :loading="sending"
                    @click="onSendBindCode"
                  >
                    {{ countdown > 0 ? `${countdown}s 后重发` : "获取验证码" }}
                  </el-button>
                </div>
              </el-form-item>

              <el-form-item v-else label="账号密码">
                <el-input
                  v-model="password"
                  type="password"
                  show-password
                  placeholder="请输入已有账号的登录密码"
                />
              </el-form-item>

              <el-button
                class="oauth-cta-btn"
                type="primary"
                size="large"
                :loading="submitting"
                @click="onBindSubmit"
              >
                验证并绑定账号
              </el-button>
            </el-form>
          </div>

          <div v-else class="oauth-pane">
            <div class="oauth-new-summary">
              <div class="oauth-new-summary__title">将为你创建全新系统账号</div>
              <p>
                系统会基于 <strong>{{ pending.providerName || pending.provider }}</strong>
                返回的资料自动生成账号并完成关联：
              </p>
              <div class="oauth-new-kv">
                <div><span>昵称</span><strong>{{ pending.nickname || "新用户" }}</strong></div>
                <div v-if="pending.email"><span>邮箱</span><strong>{{ pending.email }}</strong></div>
                <div v-if="pending.phone"><span>手机</span><strong>{{ pending.phone }}</strong></div>
              </div>
            </div>

            <el-checkbox v-model="ackNew" class="mb-4">
              我确认不绑定已有账号，直接创建新账号并登录
            </el-checkbox>

            <el-button
              class="oauth-cta-btn"
              type="primary"
              size="large"
              :disabled="!ackNew"
              :loading="submitting"
              @click="onCreateNew"
            >
              确认创建新账号并登录
            </el-button>
          </div>
        </template>
      </div>
    </main>

    <CaptchaDialog
      ref="captchaDialogRef"
      v-model:visible="captchaVisible"
      :captcha-type="captchaType"
      @confirm="onCaptchaConfirm"
    />
  </div>
</template>

<style lang="scss" scoped>
.oauth-shell {
  display: grid;
  grid-template-columns: minmax(360px, 44%) 1fr;
  min-height: 100vh;
  background: #f4f7fb;
}

@media (max-width: 960px) {
  .oauth-shell {
    grid-template-columns: 1fr;
  }

  .oauth-brand {
    display: none;
  }
}

.oauth-brand {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  padding: 56px 48px;
  color: #fff;
  background: linear-gradient(145deg, #0b63ce 0%, #0ea5e9 55%, #14b8a6 100%);
}

.oauth-brand__glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.2), transparent 45%),
    radial-gradient(circle at 85% 80%, rgba(16, 185, 129, 0.28), transparent 50%);
  pointer-events: none;
}

.oauth-brand__inner {
  position: relative;
  z-index: 1;
  max-width: 460px;
}

.oauth-brand__pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(8px);
}

.oauth-brand__title {
  margin: 24px 0 16px;
  font-size: 38px;
  font-weight: 700;
  line-height: 1.22;
  letter-spacing: -0.02em;
}

.oauth-brand__desc {
  margin: 0 0 28px;
  font-size: 15px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.88);
}

.oauth-brand__list {
  margin: 0 0 36px;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.92);

  li {
    position: relative;
    padding-left: 20px;

    &::before {
      content: "";
      position: absolute;
      left: 0;
      top: 8px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #67e8f9;
    }
  }
}

.oauth-brand__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.stat-box {
  padding: 16px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);

  strong {
    display: block;
    font-size: 18px;
    font-weight: 700;
  }

  span {
    display: block;
    margin-top: 4px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.8);
  }
}

.oauth-main {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background:
    radial-gradient(circle at 85% 15%, rgba(14, 165, 233, 0.08), transparent 40%),
    radial-gradient(circle at 15% 85%, rgba(20, 184, 166, 0.08), transparent 40%),
    #f8fafc;
}

.oauth-card {
  width: 100%;
  max-width: 480px;
  padding: 36px 36px 32px;
  border-radius: 20px;
  background: #fff;
  box-shadow:
    0 20px 50px rgba(15, 23, 42, 0.06),
    0 0 0 1px rgba(226, 232, 240, 0.75);
}

.oauth-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.oauth-topbar__brand {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.oauth-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border: 0;
  border-radius: 999px;
  font-size: 13px;
  color: #475569;
  background: #f1f5f9;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    color: var(--el-color-primary);
    background: #e0f2fe;
  }
}

.oauth-heading {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
}

.oauth-sub {
  margin: 6px 0 20px;
  font-size: 14px;
  color: #64748b;
}

.oauth-state-box {
  padding: 36px 0;
  text-align: center;
  font-size: 14px;
  color: #64748b;
}

.oauth-profile-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: 14px;
  border-radius: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.oauth-profile-card__avatar {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  color: #fff;
  font-size: 22px;
  background: var(--el-color-primary);

  &.is-github {
    background: #24292f;
  }

  &.is-gitee {
    background: #c71d23;
  }

  &.is-google {
    color: #4285f4;
    background: #fff;
    box-shadow: 0 0 0 1px #e2e8f0;
  }
}

.oauth-profile-card__info {
  flex: 1;
  min-width: 0;
}

.oauth-profile-card__name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
}

.oauth-profile-card__tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  color: #0369a1;
  background: #e0f2fe;
}

.oauth-profile-card__meta {
  margin-top: 3px;
  font-size: 12px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.oauth-profile-card__ok {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #047857;
  background: #d1fae5;
}

.oauth-match-tip {
  padding: 10px 14px;
  margin-bottom: 16px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.55;
  color: #075985;
  background: #f0f9ff;
  border: 1px solid #bae6fd;
}

.oauth-switch {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  padding: 5px;
  margin-bottom: 18px;
  border-radius: 12px;
  background: #f1f5f9;
}

.oauth-switch__btn {
  height: 38px;
  border: 0;
  border-radius: 9px;
  font-size: 14px;
  font-weight: 500;
  color: #64748b;
  background: transparent;
  cursor: pointer;
  transition: all 0.18s ease;

  &.is-active {
    color: #0f172a;
    font-weight: 600;
    background: #fff;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  }
}

.oauth-method-pills {
  display: inline-flex;
  gap: 8px;
  margin-bottom: 14px;
}

.oauth-channel-pills {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-bottom: 14px;
}

.channel-pill {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  font-size: 13px;
  font-weight: 500;
  color: #475569;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s ease;

  &.is-active {
    color: #0284c7;
    font-weight: 600;
    border-color: #0ea5e9;
    background: rgba(14, 165, 233, 0.08);
  }
}

.channel-pill__hint {
  font-size: 11px;
  font-weight: 400;
  color: #64748b;
}

.method-pill {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  font-size: 13px;
  color: #475569;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s ease;

  &.is-active {
    color: var(--el-color-primary);
    font-weight: 600;
    border-color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 8%, #fff);
  }
}

.oauth-pane :deep(.el-input__wrapper) {
  min-height: 44px;
  border-radius: 10px;
}

.oauth-code-row {
  display: flex;
  width: 100%;
  gap: 10px;
}

.oauth-send-btn {
  flex-shrink: 0;
  height: 44px;
  border-radius: 10px;
}

.oauth-cta-btn {
  width: 100%;
  height: 46px;
  margin-top: 6px;
  border: 0;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  background: linear-gradient(90deg, #0284c7 0%, #0ea5e9 55%, #14b8a6 100%);
  box-shadow: 0 10px 22px rgba(14, 165, 233, 0.25);

  &:hover:not(:disabled) {
    opacity: 0.94;
  }
}

.oauth-new-summary {
  padding: 16px;
  margin-bottom: 14px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 13px;
  line-height: 1.65;
  color: #334155;
}

.oauth-new-summary__title {
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.oauth-new-kv {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #cbd5e1;

  div {
    display: flex;
    justify-content: space-between;
    font-size: 13px;

    span {
      color: #64748b;
    }

    strong {
      color: #0f172a;
    }
  }
}
</style>

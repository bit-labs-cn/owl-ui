<script setup lang="ts">
import { useOAuthCallback } from "../../../../ui/composables/oauth";
import CaptchaDialog from "./components/CaptchaDialog.vue";
import Github from "@iconify-icons/ri/github-fill";
import Google from "@iconify-icons/ri/google-fill";
import Gitee from "@iconify-icons/ri/git-branch-fill";
import ShieldCheck from "@iconify-icons/ri/shield-check-line";
import ArrowLeft from "@iconify-icons/ri/arrow-left-line";

defineOptions({ name: "OAuthCallback" });

const providerIcon = (provider: string) => {
  if (provider === "github") return Github;
  if (provider === "google") return Google;
  if (provider === "gitee") return Gitee;
  return null;
};

const {
  router,
  brandName,
  loadingPage,
  pageErr,
  pending,
  choice,
  bindMethod,
  codeChannel,
  account,
  code,
  password,
  ackNew,
  submitting,
  mfaTicket,
  mfaCode,
  tenantTicket,
  tenants,
  tenantCode,
  sending,
  countdown,
  captchaVisible,
  captchaType,
  captchaDialogRef,
  matchNotice,
  onChallenge,
  onSelectChannel,
  onSendBindCode,
  onCaptchaConfirm,
  onBindSubmit,
  onCreateNew
} = useOAuthCallback();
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
        <h1 class="oauth-brand__title">一次授权<br />打通全平台账号</h1>
        <p class="oauth-brand__desc">
          将第三方身份与你的
          {{ brandName }} 账号安全关联，或直接基于第三方资料快速生成独立账号。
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
          <el-alert
            type="warning"
            :closable="false"
            :title="pageErr"
            show-icon
          />
          <OwlButton
            intent="back"
            class="w-full mt-5"
            type="primary"
            size="large"
            @click="router.replace('/login')"
          >
            返回重新登录
          </OwlButton>
        </div>

        <form
          v-else-if="mfaTicket || tenantTicket"
          @submit.prevent="onChallenge"
        >
          <h2 class="oauth-heading">
            {{ mfaTicket ? "双因素验证" : "选择租户" }}
          </h2>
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
          <OwlButton
            intent="login"
            class="w-full mt-5"
            type="primary"
            native-type="submit"
            size="large"
            :loading="submitting"
            :disabled="mfaTicket ? !mfaCode.trim() : !tenantCode"
          >
            继续登录
          </OwlButton>
        </form>

        <template v-else-if="pending">
          <h2 class="oauth-heading">关联已有账号或新建账号</h2>
          <p class="oauth-sub">
            已完成
            {{
              pending.providerName || pending.provider
            }}
            授权，请选择下一步操作
          </p>

          <div class="oauth-profile-card">
            <div
              class="oauth-profile-card__avatar"
              :class="'is-' + pending.provider"
            >
              <IconifyIconOffline
                v-if="providerIcon(pending.provider)"
                :icon="providerIcon(pending.provider)"
              />
              <span v-else>{{
                (pending.providerName || pending.provider).slice(0, 1)
              }}</span>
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
                <span v-if="!pending.email && !pending.phone"
                  >未提供公开邮箱或手机号</span
                >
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
                <span
                  v-if="pending.matchedEmailHint"
                  class="channel-pill__hint"
                >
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
                <span
                  v-if="pending.matchedPhoneHint"
                  class="channel-pill__hint"
                >
                  {{ pending.matchedPhoneHint }}
                </span>
              </button>
            </div>

            <el-form
              label-position="top"
              size="large"
              @submit.prevent="onBindSubmit"
            >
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
                  <OwlButton
                    intent="notify"
                    class="oauth-send-btn"
                    :disabled="countdown > 0 || sending"
                    :loading="sending"
                    @click="onSendBindCode"
                  >
                    {{ countdown > 0 ? `${countdown}s 后重发` : "获取验证码" }}
                  </OwlButton>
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

              <OwlButton
                intent="login"
                class="oauth-cta-btn"
                type="primary"
                size="large"
                :loading="submitting"
                @click="onBindSubmit"
              >
                验证并绑定账号
              </OwlButton>
            </el-form>
          </div>

          <div v-else class="oauth-pane">
            <div class="oauth-new-summary">
              <div class="oauth-new-summary__title">将为你创建全新系统账号</div>
              <p>
                系统会基于
                <strong>{{ pending.providerName || pending.provider }}</strong>
                返回的资料自动生成账号并完成关联：
              </p>
              <div class="oauth-new-kv">
                <div>
                  <span>昵称</span
                  ><strong>{{ pending.nickname || "新用户" }}</strong>
                </div>
                <div v-if="pending.email">
                  <span>邮箱</span><strong>{{ pending.email }}</strong>
                </div>
                <div v-if="pending.phone">
                  <span>手机</span><strong>{{ pending.phone }}</strong>
                </div>
              </div>
            </div>

            <el-checkbox v-model="ackNew" class="mb-4">
              我确认不绑定已有账号，直接创建新账号并登录
            </el-checkbox>

            <OwlButton
              intent="login"
              class="oauth-cta-btn"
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
  grid-template-columns: minmax(360px, 40%) minmax(0, 1fr);
  min-height: 100vh;
  background: var(--owl-canvas);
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
  background: linear-gradient(
    145deg,
    var(--owl-solid),
    color-mix(in srgb, var(--owl-solid), black 24%)
  );
}

.oauth-brand__glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      circle at 20% 20%,
      rgba(255, 255, 255, 0.2),
      transparent 45%
    ),
    radial-gradient(
      circle at 85% 80%,
      rgba(16, 185, 129, 0.28),
      transparent 50%
    );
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
    radial-gradient(
      circle at 85% 15%,
      rgba(14, 165, 233, 0.08),
      transparent 40%
    ),
    radial-gradient(
      circle at 15% 85%,
      rgba(20, 184, 166, 0.08),
      transparent 40%
    ),
    var(--owl-heading);
}

.oauth-card {
  width: 100%;
  max-width: 480px;
  padding: 36px 36px 32px;
  border-radius: 20px;
  background: var(--owl-surface);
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
  color: var(--el-text-color-primary);
}

.oauth-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border: 0;
  border-radius: 999px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  background: var(--owl-heading);
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;

  &:hover {
    color: var(--el-color-primary);
    background: var(--owl-highlight);
  }
}

.oauth-heading {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.oauth-sub {
  margin: 6px 0 20px;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.oauth-state-box {
  padding: 36px 0;
  text-align: center;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.oauth-profile-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: 14px;
  border-radius: 14px;
  background: var(--owl-heading);
  border: 1px solid var(--owl-line);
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
    background: var(--owl-surface);
    box-shadow: 0 0 0 1px var(--owl-line);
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
  color: var(--el-text-color-primary);
}

.oauth-profile-card__tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  color: #0369a1;
  background: var(--owl-highlight);
}

.oauth-profile-card__meta {
  margin-top: 3px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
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
  background: var(--el-color-success-light-9);
}

.oauth-match-tip {
  padding: 10px 14px;
  margin-bottom: 16px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.55;
  color: #075985;
  background: var(--owl-heading);
  border: 1px solid #bae6fd;
}

.oauth-switch {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  padding: 5px;
  margin-bottom: 18px;
  border-radius: 12px;
  background: var(--owl-heading);
}

.oauth-switch__btn {
  height: 38px;
  border: 0;
  border-radius: 9px;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
  background: transparent;
  cursor: pointer;
  transition: all 0.18s ease;

  &.is-active {
    color: var(--el-text-color-primary);
    font-weight: 600;
    background: var(--owl-surface);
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
  border: 1px solid var(--owl-line);
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-regular);
  background: var(--owl-surface);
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
  color: var(--el-text-color-secondary);
}

.method-pill {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid var(--owl-line);
  font-size: 13px;
  color: var(--el-text-color-regular);
  background: var(--owl-surface);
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
  background: var(--owl-heading);
  border: 1px solid var(--owl-line);
  font-size: 13px;
  line-height: 1.65;
  color: var(--el-text-color-primary);
}

.oauth-new-summary__title {
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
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
      color: var(--el-text-color-secondary);
    }

    strong {
      color: var(--el-text-color-primary);
    }
  }
}
</style>

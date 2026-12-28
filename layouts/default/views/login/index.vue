<script setup lang="ts">
import { useDefaultLogin } from "./useDefaultLogin";
import { useI18n } from "vue-i18n";

import { loginRules } from "./loginRules";
import { fallbackLogo } from "../../../../assets/logo";
import { useNav } from "../../shell/hooks/useNav";
import type { FormInstance } from "element-plus";
import AccountPicker from "./components/AccountPicker.vue";

import { useRenderIcon } from "../../components/ReIcon/src/hooks";
import { ref } from "vue";
import { useTranslationLang } from "../../shell/hooks/useTranslationLang";
import { useColorMode } from "../../state/colorMode";
import type { LoginCaptchaAnswer } from "../../../../core/api/user";
import MfaChallenge from "./components/MfaChallenge.vue";
import CaptchaDialog from "./components/CaptchaDialog.vue";

import Sun from "@iconify-icons/ri/sun-line";
import Moon from "@iconify-icons/ri/moon-line";
import globalization from "../../../../assets/svg/globalization.svg?component";
import Lock from "@iconify-icons/ri/lock-2-line";
import Check from "@iconify-icons/ep/check";
import User from "@iconify-icons/ri/user-3-line";
import Github from "@iconify-icons/ri/github-fill";
import Google from "@iconify-icons/ri/google-fill";
import Gitee from "@iconify-icons/ri/git-branch-fill";
import Owl from "@iconify-icons/ri/shield-keyhole-fill";

const usernamePrefixIcon = useRenderIcon(User);
const passwordPrefixIcon = useRenderIcon(Lock);

defineOptions({
  name: "Login"
});
const {
  ruleForm,
  loading,
  rememberMe,
  accounts,
  choosingAccount,
  chooseAccount,
  cancelAccount,
  addingAccount,
  useAnotherAccount,
  tenantOptions,
  selectedTenantId,
  tenantTicket,
  mfaTicket,
  verifyChallenge,
  captchaVisible,
  captchaType,
  oauthProviders,
  oauthLoading,
  submitLogin,
  resetTenantSelection,
  enterTenant,
  onOAuthLogin
} = useDefaultLogin();
const ruleFormRef = ref<FormInstance>();
const capsLockOn = ref(false);
function checkCaps(event: KeyboardEvent) {
  capsLockOn.value = Boolean(event.getModifierState?.("CapsLock"));
}

const { t } = useI18n();
const { isDark, toggleTheme } = useColorMode();
const { title, getLogo, getDropdownItemStyle, getDropdownItemClass } = useNav();
const { locale, translationCh, translationEn } = useTranslationLang();

const captchaDialogRef = ref<InstanceType<typeof CaptchaDialog>>();

const onLogin = async (formEl: FormInstance | undefined) => {
  if (loading.value || !formEl || choosingAccount.value) return;
  await formEl.validate(async valid => {
    if (!valid) return;
    loading.value = true;
    try {
      await submitLogin();
    } finally {
      loading.value = false;
    }
  });
};

const onCaptchaConfirm = async (captcha: LoginCaptchaAnswer) => {
  loading.value = true;
  try {
    const ok = await submitLogin(captcha);
    if (!ok && captchaVisible.value) {
      await captchaDialogRef.value?.refresh?.();
    }
  } catch {
    await captchaDialogRef.value?.refresh?.();
  } finally {
    loading.value = false;
  }
};

const oauthIcon = (provider: string) => {
  if (provider === "github") return Github;
  if (provider === "google") return Google;
  if (provider === "gitee") return Gitee;
  if (provider === "owl") return Owl;
  return null;
};
</script>

<template>
  <main class="login-page">
    <MfaChallenge
      v-if="mfaTicket && !tenantTicket"
      :brand="title"
      :verify="verifyChallenge"
      @back="mfaTicket = ''"
    />
    <div v-else class="login-panel">
      <div class="login-tools">
        <button
          type="button"
          :aria-label="t(isDark ? 'login.lightMode' : 'login.darkMode')"
          @click="toggleTheme"
        >
          <IconifyIconOffline :icon="isDark ? Sun : Moon" />
        </button>
        <el-dropdown trigger="click">
          <button type="button" :aria-label="t('login.language')">
            <globalization />
          </button>
          <template #dropdown>
            <el-dropdown-menu class="translation">
              <el-dropdown-item
                :style="getDropdownItemStyle(locale, 'zh')"
                :class="['dark:!text-white', getDropdownItemClass(locale, 'zh')]"
                @click="translationCh"
              >
                <IconifyIconOffline
                  v-show="locale === 'zh'"
                  class="check-zh"
                  :icon="Check"
                />
                简体中文
              </el-dropdown-item>
              <el-dropdown-item
                :style="getDropdownItemStyle(locale, 'en')"
                :class="['dark:!text-white', getDropdownItemClass(locale, 'en')]"
                @click="translationEn"
              >
                <span v-show="locale === 'en'" class="check-en">
                  <IconifyIconOffline :icon="Check" />
                </span>
                English
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <section class="login-box login-glass" aria-labelledby="login-brand">
        <header class="login-brand">
          <img @error="fallbackLogo" :src="getLogo()" alt="" />
          <h1 id="login-brand">{{ title || "Owl Admin" }}</h1>
          <h2 v-if="choosingAccount || tenantTicket || addingAccount">
            {{ choosingAccount ? "选择账号" : tenantTicket ? "选择登录租户" : "添加账号" }}
          </h2>
          <p v-if="!tenantTicket && (choosingAccount || addingAccount)" class="login-subtitle">
            {{ choosingAccount ? "仅切换当前标签页" : "其他账号将保持登录" }}
          </p>
        </header>

        <AccountPicker
          v-if="choosingAccount"
          :accounts="accounts"
          :loading="loading"
          @select="chooseAccount"
          @add="useAnotherAccount = true"
        />
        <el-form
          v-else
          ref="ruleFormRef"
          :model="ruleForm"
          :rules="loginRules"
          size="large"
          label-position="top"
          @submit.prevent="onLogin(ruleFormRef)"
        >
          <OwlButton
            intent="back"
            v-if="
              addingAccount ||
              (accounts.length && !mfaTicket && !tenantTicket)
            "
            link
            type="primary"
            @click="cancelAccount"
            >{{
              addingAccount ? "返回当前账号" : "返回账号列表"
            }}</OwlButton>
          <div v-if="tenantTicket" class="tenant-picker">
            <div class="tenant-select-list">
              <button
                v-for="item in tenantOptions"
                :key="item.code"
                type="button"
                class="tenant-option-card"
                :class="{ 'is-active': selectedTenantId === item.code }"
                @click="selectedTenantId = item.code"
                @dblclick="enterTenant(item.code)"
              >
                <div class="tenant-option-card__main">
                  <div class="tenant-option-card__name">
                    <span>{{ item.name }}</span>
                    <el-tag
                      v-if="item.isPlatform"
                      size="small"
                      type="warning"
                      effect="light"
                    >
                      平台
                    </el-tag>
                    <el-tag
                      v-if="item.isDelegated"
                      size="small"
                      type="primary"
                      effect="light"
                    >
                      授权超管
                    </el-tag>
                    <el-tag
                      v-else-if="item.isAdmin"
                      size="small"
                      type="success"
                      effect="light"
                    >
                      管理员
                    </el-tag>
                  </div>
                  <div class="tenant-option-card__code">
                    {{ item.code }}
                  </div>
                </div>
                <IconifyIconOffline
                  v-if="selectedTenantId === item.code"
                  class="tenant-option-card__check"
                  :icon="Check"
                />
              </button>
            </div>
            <div class="tenant-picker__back">
              <OwlButton intent="back" link type="primary" @click="resetTenantSelection">
                返回账号登录
              </OwlButton>
            </div>
          </div>
          <template v-if="!tenantTicket && !mfaTicket">
            <div>
              <el-form-item :label="t('login.pureUsername')" prop="username">
                <el-input
                  v-model="ruleForm.username"
                  autocomplete="username"
                  :placeholder="t('login.pureUsername')"
                  autofocus
                  clearable
                  :prefix-icon="usernamePrefixIcon"
                />
              </el-form-item>
            </div>

            <div>
              <el-form-item :label="t('login.purePassword')" prop="password">
                <el-input
                  v-model="ruleForm.password"
                  clearable
                  type="password"
                  autocomplete="current-password"
                  :placeholder="t('login.purePassword')"
                  show-password
                  :prefix-icon="passwordPrefixIcon"
                  @keydown="checkCaps"
                  @keyup="checkCaps"
                  @blur="capsLockOn = false"
                />
                <span v-if="capsLockOn" class="caps-hint">已开启大写锁定 (Caps Lock)</span>
              </el-form-item>
            </div>
          </template>

          <div v-if="!tenantTicket && !mfaTicket" class="login-form-options">
            <el-checkbox v-model="rememberMe" :label="t('login.rememberAccount')" />
          </div>

          <div>
            <OwlButton
              intent="login"
              class="login-submit-btn"
              native-type="submit"
              size="default"
              type="primary"
              :loading="loading"
              :disabled="Boolean(tenantTicket && !selectedTenantId)"
            >
              {{ tenantTicket ? "进入租户" : t("login.pureLogin") }}
            </OwlButton>
          </div>
        </el-form>
        <div
          v-if="
            oauthProviders.length &&
            !choosingAccount &&
            !mfaTicket &&
            !tenantTicket
          "
          class="oauth-login"
        >
          <div class="oauth-login__divider"><span>{{ t("login.otherMethods") }}</span></div>
          <div class="oauth-login__list">
            <button
              v-for="item in oauthProviders"
              :key="item.provider"
              type="button"
              class="oauth-login__btn"
              :class="'oauth-login__btn--' + item.provider"
              :title="item.name"
              :aria-label="item.name"
              :disabled="oauthLoading"
              @click="onOAuthLogin(item)"
            >
              <IconifyIconOffline
                v-if="oauthIcon(item.provider)"
                :icon="oauthIcon(item.provider)"
              />
              <span v-if="oauthProviders.length === 1 || !oauthIcon(item.provider)">{{ item.name }}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
    <CaptchaDialog
      ref="captchaDialogRef"
      v-model:visible="captchaVisible"
      :captcha-type="captchaType"
      @confirm="onCaptchaConfirm"
    />
  </main>
</template>

<style lang="scss">
@import url("../../styles/login.css");
</style>

<style lang="scss" scoped>
:deep(.el-input-group__append, .el-input-group__prepend) {
  padding: 0;
}

.translation {
  ::v-deep(.el-dropdown-menu__item) {
    padding: 5px 40px;
  }

  .check-zh {
    position: absolute;
    left: 20px;
  }

  .check-en {
    position: absolute;
    left: 20px;
  }
}

.login-subtitle {
  margin: 6px 0 0;
  font-size: 13.5px;
  font-weight: normal;
  color: var(--login-muted);
}

.caps-hint {
  display: inline-block;
  margin-top: 5px;
  font-size: 12px;
  color: var(--el-color-warning);
}

.tenant-picker {
  margin-bottom: 16px;
}

.tenant-select-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 280px;
  overflow-y: auto;
  padding: 2px;
}

.tenant-option-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  background: var(--el-bg-color);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}

.tenant-option-card:hover {
  border-color: var(--el-color-primary);
}

.tenant-option-card.is-active {
  border-color: var(--el-color-primary);
  background: color-mix(
    in srgb,
    var(--el-color-primary) 7%,
    var(--el-bg-color)
  );
  box-shadow: 0 0 0 1px
    color-mix(in srgb, var(--el-color-primary) 25%, transparent);
}

.tenant-option-card__main {
  min-width: 0;
  flex: 1;
}

.tenant-option-card__name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.tenant-option-card__code {
  margin-top: 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.tenant-option-card__check {
  flex-shrink: 0;
  font-size: 18px;
  color: var(--el-color-primary);
}

.tenant-picker__back {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
</style>

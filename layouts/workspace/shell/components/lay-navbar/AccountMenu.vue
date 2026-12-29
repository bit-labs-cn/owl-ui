<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { ElMessage } from "element-plus";
import { forgetAccount, type AccountSummary } from "../../../../../core/storage/browserAccounts";
import { useUserStoreHook } from "../../../../../core/auth/session";
import { tabAccountsEnabled } from "../../../../../core/storage/accountStorage";
import { useAccountList, useAccountLogin } from "../../../../../ui/composables/accounts";
import User from "@iconify-icons/ri/user-settings-line";
import Settings from "@iconify-icons/ri/settings-3-line";
import Logout from "@iconify-icons/ri/logout-circle-r-line";
import LogoutAll from "@iconify-icons/ri/logout-box-r-line";
import Close from "@iconify-icons/ri/close-line";
import Add from "@iconify-icons/ri/add-line";
import Check from "@iconify-icons/ri/check-line";

const props = withDefaults(defineProps<{ placement?: string }>(), {
  placement: "bottom-end"
});
const { t } = useI18n();
const router = useRouter();
const store = useUserStoreHook();
const multiple = tabAccountsEnabled();
const open = ref(false);
const confirming = ref(false);
const busy = ref(false);
const { accounts, current, refresh } = useAccountList();
const { activateAccount } = useAccountLogin();
const selected = ref("");

function addAccount() {
  open.value = false;
  return router.push({ path: "/login", query: { account: "add" } });
}

async function switchAccount(account: AccountSummary) {
  if (busy.value || account.key === current.value) return;
  busy.value = true;
  try {
    if (await activateAccount(account)) {
      open.value = false;
      // 清除上一账号的业务组件和内存缓存，保留登录流程选出的首页。
      location.reload();
    }
  } finally {
    refresh();
    busy.value = false;
  }
}

function askLogout() {
  open.value = false;
  if (!multiple) {
    void store.logOut();
    return;
  }
  refresh();
  if (!accounts.value.length) {
    void store.logOut();
    return;
  }
  selected.value = current.value;
  confirming.value = true;
}

async function logout() {
  const account = accounts.value.find(item => item.key === selected.value);
  if (!account || busy.value) return;
  confirming.value = false;
  if (account.key === current.value) {
    await store.logOut();
  } else {
    forgetAccount(account.key);
    refresh();
    ElMessage.success("已退出 " + (account.nickname || account.username));
  }
}

function logoutAll() {
  if (busy.value) return;
  confirming.value = false;
  refresh();
  for (const account of accounts.value) {
    if (account.key !== current.value) forgetAccount(account.key);
  }
  return store.logOut();
}
</script>

<template>
  <el-popover v-model:visible="open" trigger="click" :placement="props.placement as any"
    :width="multiple ? 284 : 164" :show-arrow="false" :popper-style="{ padding: '6px', borderRadius: '14px' }"
    @show="refresh">
    <template #reference><slot /></template>
    <div v-loading="busy" class="account-menu">
      <template v-if="multiple">
        <div class="caption">切换账号</div>
        <div class="account-list">
          <button v-for="item in accounts" :key="item.key" class="row" :class="{ current: item.key === current }"
            :disabled="item.key === current || busy" @click="switchAccount(item)">
            <el-avatar :size="34" :src="item.avatar">{{ (item.nickname || item.username).slice(0, 1) }}</el-avatar>
            <span class="identity">{{ item.nickname || item.username }}<small>@{{ item.username }}</small></span>
            <IconifyIconOffline v-if="item.key === current" :icon="Check" class="active" aria-label="当前账号" />
          </button>
        </div>
        <button class="row" :disabled="busy" @click="addAccount">
          <IconifyIconOffline :icon="Add" />添加账号
        </button>
        <hr />
      </template>
      <button class="row" @click="open = false; router.push('/profile')">
        <IconifyIconOffline :icon="User" />个人中心
      </button>
      <button class="row" @click="open = false; router.push('/preferences')">
        <IconifyIconOffline :icon="Settings" />系统设置
      </button>
      <button class="row" :disabled="busy" @click="askLogout">
        <IconifyIconOffline :icon="Logout" />{{ t("buttons.pureLoginOut") }}
      </button>
    </div>
  </el-popover>

  <el-dialog
    v-model="confirming"
    append-to-body
    align-center
    width="min(420px, 92vw)"
    :title="accounts.length > 1 ? '退出哪个账号？' : '退出登录'"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    :show-close="!busy"
    destroy-on-close
    class="logout-dialog"
  >
    <!-- 单账号模式：简洁确认，不出现多余的“退出所选 / 退出所有” -->
    <div v-if="accounts.length <= 1" class="single-logout">
      <div class="logout-badge" aria-hidden="true">
        <IconifyIconOffline :icon="Logout" />
      </div>
      <div v-if="accounts[0]" class="single-account-chip">
        <el-avatar :size="38" :src="accounts[0].avatar">
          {{ (accounts[0].nickname || accounts[0].username).slice(0, 1) }}
        </el-avatar>
        <div class="identity">
          <strong>{{ accounts[0].nickname || accounts[0].username }}</strong>
          <small>@{{ accounts[0].username }}</small>
        </div>
        <span class="current-tag">当前</span>
      </div>
      <p class="hint">仅退出此浏览器的管理端登录态，其他设备不受影响。</p>
    </div>

    <!-- 多账号模式：精炼卡片选择 -->
    <div v-else class="multi-logout">
      <div class="account-list" role="radiogroup" aria-label="选择要退出的账号">
        <button
          v-for="item in accounts"
          :key="item.key"
          type="button"
          role="radio"
          class="row option"
          :class="{ 'is-selected': selected === item.key }"
          :aria-checked="selected === item.key"
          :disabled="busy"
          @click="selected = item.key"
        >
          <el-avatar :size="36" :src="item.avatar">
            {{ (item.nickname || item.username).slice(0, 1) }}
          </el-avatar>
          <span class="identity">
            <strong>{{ item.nickname || item.username }}</strong>
            <small>@{{ item.username }}</small>
          </span>
          <span v-if="item.key === current" class="current-tag">当前</span>
          <span class="radio-dot">
            <IconifyIconOffline v-if="selected === item.key" :icon="Check" />
          </span>
        </button>
      </div>
      <p class="hint">仅退出此浏览器中的管理端账号，其他设备不受影响。</p>
    </div>

    <template #footer>
      <div class="logout-footer" :class="{ 'is-multi': accounts.length > 1 }">
        <el-button
          v-if="accounts.length > 1"
          type="danger"
          plain
          class="logout-all-btn"
          :disabled="busy"
          @click="logoutAll"
        >
          <IconifyIconOffline :icon="LogoutAll" class="btn-icon" />
          退出全部
        </el-button>
        <div class="footer-right">
          <el-button
            type="info"
            plain
            :disabled="busy"
            @click="confirming = false"
          >
            <IconifyIconOffline :icon="Close" class="btn-icon" />
            取消
          </el-button>
          <el-button
            type="danger"
            :loading="busy"
            :disabled="
              accounts.length > 1 &&
              !accounts.some(item => item.key === selected)
            "
            @click="accounts.length > 1 ? logout() : logoutAll()"
          >
            <IconifyIconOffline v-if="!busy" :icon="Logout" class="btn-icon" />
            {{ accounts.length > 1 ? "退出所选" : "确认退出" }}
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped>
.caption, small, .hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.caption { padding: 8px 12px 4px; }
.account-list { max-height: min(340px, 45vh); overflow-y: auto; }
.account-list:has(.option) { max-height: clamp(64px, 100dvh - 340px, 340px); }
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  color: var(--el-text-color-primary);
  font-size: 14px;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}
.row:disabled { cursor: default; }
.row.current { background: var(--el-color-primary-light-9); }
.row:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: -2px; }
.row .identity { font-weight: 500; }
.row .identity small { font-weight: 400; }
.row + .row { margin-top: 3px; }
.row:not(:disabled):hover { background: var(--el-fill-color-light); }
.row svg { flex: none; font-size: 18px; }
.identity { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.4; }
.identity strong { display: block; font-size: 14px; font-weight: 600; color: var(--el-text-color-primary); }
.identity small { display: block; }
.active { color: var(--owl-link); }
.el-avatar { flex: none; background: var(--owl-highlight); color: var(--owl-link); font-weight: 600; }
hr { margin: 5px 10px; border: 0; border-top: 1px solid var(--owl-line); }

.single-logout {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 6px 0 2px;
}
.logout-badge {
  display: inline-grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--el-color-danger) 11%, transparent);
  color: var(--el-color-danger);
  font-size: 22px;
}
.single-account-chip {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--owl-heading);
  border: 1px solid var(--owl-line);
}
.current-tag {
  flex: none;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--owl-link);
  background: var(--owl-highlight);
}
.option {
  border: 1.5px solid var(--owl-line);
  border-radius: 12px;
  padding: 11px 13px;
  transition: border-color var(--owl-motion), background-color var(--owl-motion), box-shadow var(--owl-motion);
}
.option + .option { margin-top: 8px; }
.option.is-selected {
  border-color: var(--owl-link);
  background: color-mix(in srgb, var(--owl-highlight) 58%, var(--owl-surface));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--owl-link) 12%, transparent);
}
.radio-dot {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 50%;
  border: 1.5px solid var(--el-border-color);
  color: #fff;
  transition: all var(--owl-motion);
}
.radio-dot svg { width: 12px; height: 12px; }
.option.is-selected .radio-dot {
  border-color: var(--owl-link);
  background: var(--owl-link);
}
.hint {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  text-align: center;
  color: var(--el-text-color-secondary);
}
.multi-logout .hint {
  margin-top: 14px;
}
.logout-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}
.logout-footer.is-multi {
  justify-content: space-between;
}
.footer-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.btn-icon {
  width: 15px;
  height: 15px;
  margin-right: 4px;
}
</style>

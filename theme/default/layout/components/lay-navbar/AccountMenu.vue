<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { ElMessage } from "element-plus";
import { forgetAccount, type AccountSummary } from "@bit-labs.cn/owl-ui/utils/browserAccounts";
import { useUserStoreHook } from "@bit-labs.cn/owl-ui/store/modules/user";
import { tabAccountsEnabled } from "@bit-labs.cn/owl-ui/utils/accountStorage";
import { useAccountList, useAccountLogin } from "@bit-labs.cn/owl-ui/views/login/utils/accounts";
import User from "@iconify-icons/ri/user-settings-line";
import Logout from "@iconify-icons/ri/logout-circle-r-line";
import Add from "@iconify-icons/ri/add-line";
import Check from "@iconify-icons/ri/check-line";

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
  <el-popover v-model:visible="open" trigger="click" placement="bottom-end"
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
      <button class="row" :disabled="busy" @click="askLogout">
        <IconifyIconOffline :icon="Logout" />{{ t("buttons.pureLoginOut") }}
      </button>
    </div>
  </el-popover>

  <el-dialog v-model="confirming" append-to-body align-center width="min(420px, 94vw)"
    title="退出哪个账号？" :close-on-click-modal="false" :close-on-press-escape="false"
    :show-close="!busy" destroy-on-close>
    <div class="account-list">
      <button v-for="item in accounts" :key="item.key" class="row option"
        :aria-pressed="selected === item.key" :disabled="busy" @click="selected = item.key">
        <el-avatar :size="36" :src="item.avatar">{{ (item.nickname || item.username).slice(0, 1) }}</el-avatar>
        <span class="identity">{{ item.nickname || item.username }}<small>@{{ item.username }}</small></span>
        <small v-if="item.key === current">当前账号</small>
        <IconifyIconOffline v-if="selected === item.key" :icon="Check" class="active" />
      </button>
    </div>
    <p class="hint">仅退出此浏览器中的管理端账号，其他设备不受影响。</p>
    <el-button class="action" type="primary" :loading="busy" :disabled="!accounts.some(item => item.key === selected)" @click="logout">
      退出所选账号
    </el-button>
    <el-button class="action" type="danger" plain :disabled="busy" @click="logoutAll">
      退出所有账号
    </el-button>
    <el-button class="action cancel" text :disabled="busy" @click="confirming = false">取消</el-button>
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
.identity { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.5; }
.identity small { display: block; }
.active { color: var(--el-color-primary); }
.el-avatar { flex: none; background: var(--el-color-primary-light-8); color: var(--el-color-primary); }
hr { margin: 5px 10px; border: 0; border-top: 1px solid var(--el-border-color-light); }
.option { border: 1px solid var(--el-border-color); }
.option + .option { margin-top: 8px; }
.option[aria-pressed="true"] { border-color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
.hint { margin: 18px 0; text-align: center; }
.action { width: 100%; height: 40px; margin: 0 0 8px; border-radius: 20px; }
.action.cancel { margin-bottom: 0; color: var(--el-text-color-regular); }
</style>

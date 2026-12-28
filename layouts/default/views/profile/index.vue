<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import type {
  FormInstance,
  FormRules,
  UploadRequestOptions
} from "element-plus";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  userAPI,
  type BoundIdentity,
  type OAuthProvider,
  type UserInfo
} from "../../../../core/api/user";
import { useUserStoreHook } from "../../../../core/auth/session";
import Github from "@iconify-icons/ri/github-fill";
import Google from "@iconify-icons/ri/google-fill";
import Gitee from "@iconify-icons/ri/git-branch-fill";
import Camera from "@iconify-icons/ri/camera-line";
import Avatar from "../../../../assets/user.jpg";
import User from "@iconify-icons/ri/user-3-line";
import Lock from "@iconify-icons/ri/lock-2-line";
import Links from "@iconify-icons/ri/links-line";
import Mail from "@iconify-icons/ri/mail-line";
import Phone from "@iconify-icons/ri/smartphone-line";

defineOptions({ name: "UserProfile" });

const userStore = useUserStoreHook();
const activeTab = ref("basic");
const loading = ref(false);
const savingProfile = ref(false);
const savingPassword = ref(false);
const uploadingAvatar = ref(false);

const me = ref<UserInfo>({});
const providers = ref<OAuthProvider[]>([]);
const identities = ref<BoundIdentity[]>([]);
const bindState = ref("");
let oauthPopup: Window | null = null;

enum Sex {
  Unknown = 0,
  Male = 1,
  Female = 2
}

const sexOptions = [
  { label: "保密", value: Sex.Unknown },
  { label: "男", value: Sex.Male },
  { label: "女", value: Sex.Female }
];

const profileFormRef = ref<FormInstance>();
const profileForm = reactive({
  nickname: "",
  email: "",
  phone: "",
  sex: Sex.Unknown,
  remark: ""
});

const profileRules: FormRules = {
  nickname: [{ required: true, message: "请输入用户昵称", trigger: "blur" }],
  email: [{ type: "email", message: "请输入正确的邮箱格式", trigger: "blur" }]
};

const passwordFormRef = ref<FormInstance>();
const passwordForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: ""
});

const passwordRules: FormRules = {
  oldPassword: [
    { required: true, message: "请输入当前密码", trigger: "blur" },
    { min: 6, message: "密码长度不少于 6 位", trigger: "blur" }
  ],
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 6, max: 64, message: "新密码长度为 6 到 64 位", trigger: "blur" }
  ],
  confirmPassword: [
    { required: true, message: "请再次输入新密码", trigger: "blur" },
    {
      validator: (_rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error("两次输入的新密码不一致"));
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ]
};

const roleLabels = computed(() => {
  const raw = me.value.roles ?? userStore.roles ?? [];
  return raw
    .map(item => (typeof item === "string" ? item : item?.name || ""))
    .filter(Boolean);
});

const displayAvatar = computed(
  () => me.value.avatar || userStore.avatar || Avatar
);

const boundMap = computed(() => {
  const m = new Map<string, BoundIdentity>();
  for (const item of identities.value) {
    m.set(item.provider, item);
  }
  return m;
});

const providerIcon = (provider: string) => {
  if (provider === "github") return Github;
  if (provider === "google") return Google;
  if (provider === "gitee") return Gitee;
  return null;
};

const loadAll = async () => {
  loading.value = true;
  try {
    const [meRes, provRes, idRes] = await Promise.all([
      userAPI.getMe(),
      userAPI.getOAuthProviders().catch(() => ({ success: false, data: [] })),
      userAPI.getMyIdentities().catch(() => ({ success: false, data: [] }))
    ]);
    if (meRes?.success && meRes.data) {
      me.value = meRes.data;
      profileForm.nickname = meRes.data.nickname || "";
      profileForm.email = meRes.data.email || "";
      profileForm.phone = meRes.data.phone || "";
      profileForm.sex = Number(meRes.data.sex ?? Sex.Unknown);
      profileForm.remark = meRes.data.remark || "";
    }
    providers.value = (provRes?.data ?? []).filter(p => p.provider !== "owl");
    identities.value = idRes?.data ?? [];
  } finally {
    loading.value = false;
  }
};

const onAvatarUpload = async (options: UploadRequestOptions) => {
  const file = options.file;
  if (!file.type.startsWith("image/")) {
    ElMessage.warning("请选择图片格式文件");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning("头像图片不能超过 5MB");
    return;
  }
  uploadingAvatar.value = true;
  try {
    const fd = new FormData();
    fd.append("file", file, file.name);
    const upRes = await userAPI.uploadFile(fd);
    const rawUrl = upRes?.data?.url;
    if (!upRes?.success || !rawUrl) {
      throw new Error(upRes?.msg || "头像上传失败");
    }
    const fullUrl = new URL(rawUrl, window.location.origin).toString();
    const saveRes = await userAPI.changeMyAvatar(fullUrl);
    if (!saveRes?.success) {
      throw new Error(saveRes?.msg || "更新头像失败");
    }
    me.value.avatar = fullUrl;
    await userStore.fetchAndCacheUserInfo();
    ElMessage.success("头像已更新");
  } catch (e: unknown) {
    ElMessage.error(e instanceof Error ? e.message : "头像更新失败");
  } finally {
    uploadingAvatar.value = false;
  }
};

const onSaveProfile = async () => {
  if (!profileFormRef.value || savingProfile.value) return;
  const valid = await profileFormRef.value.validate().catch(() => false);
  if (!valid) return;
  savingProfile.value = true;
  try {
    const res = await userAPI.updateMe({
      nickname: profileForm.nickname.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      sex: profileForm.sex,
      remark: profileForm.remark.trim()
    });
    if (res?.success) {
      await userStore.fetchAndCacheUserInfo();
      await loadAll();
      ElMessage.success("个人资料已保存");
    } else {
      ElMessage.error((res as { msg?: string })?.msg || "保存失败");
    }
  } finally {
    savingProfile.value = false;
  }
};

const onChangePassword = async () => {
  if (!passwordFormRef.value || savingPassword.value) return;
  const valid = await passwordFormRef.value.validate().catch(() => false);
  if (!valid) return;
  savingPassword.value = true;
  try {
    const res = await userAPI.changeMyPassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    });
    if (res?.success) {
      passwordForm.oldPassword = "";
      passwordForm.newPassword = "";
      passwordForm.confirmPassword = "";
      passwordFormRef.value.clearValidate();
      ElMessage.success("密码已修改，请妥善保管新密码");
    } else {
      ElMessage.error((res as { msg?: string })?.msg || "修改密码失败");
    }
  } finally {
    savingPassword.value = false;
  }
};

const handleOAuthMessage = async (event: MessageEvent) => {
  const data = event.data as { source?: string; state?: string } | undefined;
  if (!data || data.source !== "owl-oauth") return;
  if (!bindState.value || data.state !== bindState.value) return;
  bindState.value = "";
  oauthPopup?.close();
  oauthPopup = null;
  ElMessage.success("第三方账号关联成功");
  await loadAll();
};

const onBindProvider = (provider: string) => {
  const state =
    "bind:" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  bindState.value = state;
  const url = `/oauth2/${encodeURIComponent(provider)}/login?state=${encodeURIComponent(state)}`;
  oauthPopup?.close();
  // 不传 features 参数，在当前窗口旁的新标签页打开并保留 window.opener
  oauthPopup = window.open(url, "owl-oauth-bind");
  if (!oauthPopup) {
    bindState.value = "";
    ElMessage.warning("浏览器拦截了新标签页打开，请允许弹窗后重试");
  }
};

const onUnbindProvider = async (provider: string, name: string) => {
  try {
    await ElMessageBox.confirm(`确认解除与「${name}」的关联吗？`, "解绑确认", {
      type: "warning"
    });
  } catch {
    return;
  }
  const res = await userAPI.unbindMyIdentity(provider);
  if (res?.success) {
    ElMessage.success("已解除关联");
    await loadAll();
  }
};

onMounted(() => {
  window.addEventListener("message", handleOAuthMessage);
  void loadAll();
});

onBeforeUnmount(() => {
  window.removeEventListener("message", handleOAuthMessage);
  oauthPopup?.close();
});
</script>

<template>
  <div v-loading="loading" class="profile-page">
    <section class="profile-panel owl-surface">
      <header class="profile-header">
        <el-upload
          action="#"
          :show-file-list="false"
          accept="image/*"
          :disabled="uploadingAvatar"
          :http-request="onAvatarUpload"
        >
          <div
            class="avatar-trigger"
            :title="uploadingAvatar ? '上传中…' : '更换头像'"
          >
            <el-avatar
              v-loading="uploadingAvatar"
              :size="84"
              :src="displayAvatar"
              alt="更换头像"
            >
              {{
                (me.nickname || me.username || "U").slice(0, 1).toUpperCase()
              }}
            </el-avatar>
            <span class="camera"><IconifyIconOffline :icon="Camera" /></span>
          </div>
        </el-upload>
        <div class="account">
          <h2>{{ me.nickname || me.username || userStore.username }}</h2>
          <div class="account-info">
            <span title="登录账号"
              >@{{ me.username || userStore.username }}</span
            >
            <el-tag
              v-for="role in roleLabels"
              :key="role"
              size="small"
              effect="plain"
            >
              {{ role }}
            </el-tag>
          </div>
        </div>
      </header>

      <el-tabs v-model="activeTab" class="profile-tabs">
        <el-tab-pane name="basic">
          <template #label>
            <IconifyIconOffline :icon="User" />基本资料
          </template>
          <el-form
            ref="profileFormRef"
            :model="profileForm"
            :rules="profileRules"
            label-position="top"
            class="profile-form"
            @submit.prevent="onSaveProfile"
          >
            <el-form-item label="用户昵称" prop="nickname">
              <el-input
                v-model="profileForm.nickname"
                placeholder="请输入昵称"
              />
            </el-form-item>
            <el-form-item label="性别">
              <el-segmented v-model="profileForm.sex" :options="sexOptions" />
            </el-form-item>
            <el-form-item label="电子邮箱" prop="email">
              <el-input v-model="profileForm.email" placeholder="请输入邮箱">
                <template #prefix><IconifyIconOffline :icon="Mail" /></template>
              </el-input>
            </el-form-item>
            <el-form-item label="手机号码" prop="phone">
              <el-input v-model="profileForm.phone" placeholder="请输入手机号">
                <template #prefix
                  ><IconifyIconOffline :icon="Phone"
                /></template>
              </el-input>
            </el-form-item>
            <el-form-item class="full-row" label="个人简介">
              <el-input
                v-model="profileForm.remark"
                type="textarea"
                :rows="3"
                maxlength="255"
                show-word-limit
                placeholder="介绍一下自己吧"
              />
            </el-form-item>
            <div class="actions full-row">
              <OwlButton
                intent="save"
                type="primary"
                :loading="savingProfile"
                native-type="submit"
              >
                保存修改
              </OwlButton>
            </div>
          </el-form>
        </el-tab-pane>

        <el-tab-pane name="security">
          <template #label>
            <IconifyIconOffline :icon="Lock" />修改密码
          </template>
          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-position="top"
            class="profile-form password-form"
            @submit.prevent="onChangePassword"
          >
            <el-form-item class="full-row" label="当前密码" prop="oldPassword">
              <el-input
                v-model="passwordForm.oldPassword"
                type="password"
                autocomplete="current-password"
                show-password
                placeholder="请输入当前登录密码"
              />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input
                v-model="passwordForm.newPassword"
                type="password"
                autocomplete="new-password"
                show-password
                placeholder="请输入 6 到 64 位新密码"
              />
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirmPassword">
              <el-input
                v-model="passwordForm.confirmPassword"
                type="password"
                autocomplete="new-password"
                show-password
                placeholder="请再次输入新密码"
              />
            </el-form-item>
            <div class="actions full-row">
              <OwlButton
                intent="save"
                type="primary"
                :loading="savingPassword"
                native-type="submit"
              >
                更新密码
              </OwlButton>
            </div>
          </el-form>
        </el-tab-pane>

        <el-tab-pane name="identities">
          <template #label>
            <IconifyIconOffline :icon="Links" />第三方账号
            <span class="count" title="已关联账号数">{{
              identities.length
            }}</span>
          </template>
          <p class="identity-tip">
            关联后，可使用以下账号登录管理后台和统一认证平台。
          </p>
          <el-empty v-if="!providers.length" description="暂未启用第三方登录" />
          <div v-else class="identity-list">
            <div
              v-for="item in providers"
              :key="item.provider"
              class="identity-row"
            >
              <div class="identity-row__left">
                <div class="identity-row__icon" :class="'is-' + item.provider">
                  <IconifyIconOffline
                    v-if="providerIcon(item.provider)"
                    :icon="providerIcon(item.provider)"
                  />
                  <span v-else>{{ item.name.slice(0, 1) }}</span>
                </div>
                <div>
                  <div class="identity-row__name">{{ item.name }}</div>
                  <div
                    v-if="boundMap.get(item.provider)"
                    class="identity-row__sub is-bound"
                  >
                    已关联
                    <span v-if="boundMap.get(item.provider)?.nickname">
                      {{ boundMap.get(item.provider)?.nickname }}
                    </span>
                    {{ boundMap.get(item.provider)?.email }}
                  </div>
                  <div v-else class="identity-row__sub">未关联</div>
                </div>
              </div>
              <div>
                <OwlButton
                  intent="unlink"
                  v-if="boundMap.get(item.provider)"
                  type="danger"
                  plain
                  @click="onUnbindProvider(item.provider, item.name)"
                >
                  解除关联
                </OwlButton>
                <OwlButton
                  intent="link"
                  v-else
                  type="primary"
                  plain
                  @click="onBindProvider(item.provider)"
                >
                  立即关联
                </OwlButton>
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.profile-page {
  container-type: inline-size;
  max-width: 1190px;
  margin-inline: auto !important;
}

.profile-panel {
  --gutter: clamp(16px, 4cqi, 40px);

  overflow: hidden;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 18px;
  box-shadow: 0 6px 24px rgb(26 53 92 / 5%);
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 34px var(--gutter);
  background:
    linear-gradient(
      100deg,
      var(--el-color-primary-light-9) max(28%, 100% - 660px),
      transparent max(75%, 100% - 250px)
    ),
    url("./hills.svg") right bottom / auto 100% no-repeat,
    var(--el-color-primary-light-9);
}

.avatar-trigger {
  position: relative;
  display: flex;

  .el-avatar {
    font-size: 28px;
    background: var(--el-color-primary);
    border: 3px solid var(--el-bg-color);
    box-shadow: 0 3px 12px rgb(24 56 101 / 14%);
  }

  &:hover .camera {
    background: var(--el-color-primary-dark-2);
  }
}

.camera {
  position: absolute;
  right: -2px;
  bottom: 0;
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  font-size: 15px;
  color: var(--el-color-white);
  background: var(--el-color-primary);
  border: 2px solid var(--el-bg-color);
  border-radius: 50%;
}

.account {
  max-width: 55%;
  overflow-wrap: anywhere;

  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
}

.account-info {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 6px;
  font-size: 14px;
  color: var(--el-text-color-regular);
}

.profile-tabs {
  padding: 0 var(--gutter) 28px;
  :deep(.el-tabs__item.is-active) {
    color: var(--owl-link);
  }
  :deep(.el-form-item__label) {
    font-weight: 500;
  }
  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 40px;
    border-radius: 10px;
  }
  :deep(.el-input__wrapper.is-focus) {
    box-shadow:
      0 0 0 1px var(--owl-link) inset,
      0 0 0 3px var(--owl-highlight);
  }

  :deep(.el-tabs__header) {
    margin-bottom: 26px;
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background: var(--el-border-color-lighter);
  }

  :deep(.el-tabs__item) {
    gap: 7px;
    height: 62px;
    font-weight: 500;
  }

  :deep(svg) {
    font-size: 17px;
  }
}

.count {
  padding: 0 6px;
  font-size: 12px;
  line-height: 18px;
  background: var(--el-fill-color);
  border-radius: 9px;
}

.profile-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px 32px;

  .el-form-item {
    min-width: 0;
    margin: 0;
  }

  :deep(.el-form-item__label) {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .el-segmented {
    --el-segmented-padding: 4px;
    --el-segmented-item-selected-color: var(--el-color-primary);
    --el-segmented-item-selected-bg-color: var(--el-bg-color);
    --el-border-radius-base: 10px;

    :deep(.el-segmented__item-selected) {
      box-shadow: 0 1px 4px rgb(26 53 92 / 14%);
    }
  }

  .el-segmented,
  :deep(.el-input__wrapper) {
    width: 100%;
    min-height: 40px;
    border-radius: 8px;
  }

  :deep(.el-textarea__inner) {
    padding: 10px 12px 20px;
    border-radius: 8px;
  }
}

.full-row {
  grid-column: 1 / -1;
}

.actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid var(--el-border-color-lighter);

  .el-button {
    min-width: 112px;
    height: 38px;
    border-radius: 8px;
  }
}

@container (min-width: 960px) {
  .password-form {
    grid-template-columns: repeat(3, minmax(0, 1fr));

    .el-form-item.full-row {
      grid-column: auto;
    }
  }
}

@container (max-width: 640px) {
  .profile-header {
    gap: 14px;
    padding-block: 20px;
    background-size:
      auto,
      auto 48px,
      auto;
  }

  .profile-form {
    grid-template-columns: minmax(0, 1fr);
  }

  .profile-tabs :deep(.el-tabs__item) {
    padding-inline: 8px;
  }

  .profile-tabs :deep(.el-tabs__item svg) {
    display: none;
  }

  .actions .el-button {
    width: 100%;
  }
}

.identity-tip {
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.identity-list {
  display: flex;
  flex-direction: column;
}

.identity-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.identity-row:last-child {
  border-bottom: 0;
}

.identity-row__left {
  min-width: 0;
  overflow-wrap: anywhere;
  display: flex;
  align-items: center;
  gap: 12px;
}

.identity-row__icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  font-size: 18px;
  color: #fff;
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

.identity-row__name {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.identity-row__sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);

  &.is-bound {
    color: var(--el-color-success);
  }
}
</style>

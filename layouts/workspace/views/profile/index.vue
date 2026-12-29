<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import type { FormInstance, FormRules, UploadRequestOptions } from "element-plus";
import { ElMessage } from "element-plus";
import { confirmation } from "../../plugins/confirmation";
import { useDisplay } from "../../state/useDisplay";
import Icon from "../../shell/Icon.vue";
import Hills from "./hills.svg?component";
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
import User from "@iconify-icons/ri/user-3-line";
import Lock from "@iconify-icons/ri/lock-2-line";
import Links from "@iconify-icons/ri/links-line";
import Mail from "@iconify-icons/ri/mail-line";
import Phone from "@iconify-icons/ri/smartphone-line";

defineOptions({ name: "UserProfile" });

const userStore = useUserStoreHook();
const { text } = useDisplay();
const sections = computed(
  () =>
    [
      { key: "basic", label: text("基本资料", "Basic details"), icon: User },
      { key: "security", label: text("修改密码", "Password"), icon: Lock },
      { key: "identities", label: text("第三方账号", "Linked accounts"), icon: Links }
    ] as const
);
const activeTab = ref<(typeof sections.value)[number]["key"]>("basic");
const activeSection = computed(() => sections.value.find(s => s.key === activeTab.value)!);
const tenantName = computed(
  () =>
    userStore.tenants?.find(tenant => tenant.code === userStore.currentTenantId)?.name ||
    (userStore.isSuperAdmin && (!userStore.currentTenantId || userStore.currentTenantId === "0")
      ? text("平台全局", "Platform")
      : "")
);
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

const sexOptions = computed(() => [
  { label: text("保密", "Private"), value: Sex.Unknown },
  { label: text("男", "Male"), value: Sex.Male },
  { label: text("女", "Female"), value: Sex.Female }
]);

const profileFormRef = ref<FormInstance>();
const profileForm = reactive({
  nickname: "",
  email: "",
  phone: "",
  sex: Sex.Unknown,
  remark: ""
});

const savedProfile = computed(() => ({
  nickname: me.value.nickname || "",
  email: me.value.email || "",
  phone: me.value.phone || "",
  sex: Number(me.value.sex ?? Sex.Unknown),
  remark: me.value.remark || ""
}));
const dirty = computed(() =>
  (Object.keys(profileForm) as (keyof typeof profileForm)[]).some(
    key => profileForm[key] !== savedProfile.value[key]
  )
);
function restoreProfile() {
  Object.assign(profileForm, savedProfile.value);
  profileFormRef.value?.clearValidate();
}

const profileRules = computed<FormRules>(() => ({
  nickname: [
    { required: true, message: text("请输入用户昵称", "Enter a display name"), trigger: "blur" }
  ],
  email: [
    {
      type: "email",
      message: text("请输入正确的邮箱格式", "Enter a valid email address"),
      trigger: "blur"
    }
  ]
}));

const passwordFormRef = ref<FormInstance>();
const passwordForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: ""
});

const passwordRules = computed<FormRules>(() => ({
  oldPassword: [
    {
      required: true,
      message: text("请输入当前密码", "Enter your current password"),
      trigger: "blur"
    },
    { min: 6, message: text("密码长度不少于 6 位", "Use at least 6 characters"), trigger: "blur" }
  ],
  newPassword: [
    { required: true, message: text("请输入新密码", "Enter your new password"), trigger: "blur" },
    {
      min: 6,
      max: 64,
      message: text("新密码长度为 6 到 64 位", "Use 6 to 64 characters"),
      trigger: "blur"
    }
  ],
  confirmPassword: [
    {
      required: true,
      message: text("请再次输入新密码", "Repeat the new password"),
      trigger: "blur"
    },
    {
      validator: (_rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error(text("两次输入的新密码不一致", "The passwords do not match")));
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ]
}));

const roleLabels = computed(() => {
  const raw = me.value.roles ?? userStore.roles ?? [];
  return raw.map(item => (typeof item === "string" ? item : item?.name || "")).filter(Boolean);
});

const displayName = computed(
  () => me.value.nickname || me.value.username || userStore.nickname || userStore.username || "U"
);
const displayAvatar = computed(() => me.value.avatar || userStore.avatar || "");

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

const loadAll = async (keepDraft = false) => {
  loading.value = true;
  try {
    const [meRes, provRes, idRes] = await Promise.all([
      userAPI.getMe(),
      userAPI.getOAuthProviders().catch(() => ({ success: false, data: [] })),
      userAPI.getMyIdentities().catch(() => ({ success: false, data: [] }))
    ]);
    if (meRes?.success && meRes.data) {
      me.value = meRes.data;
      if (!keepDraft) restoreProfile();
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
    ElMessage.warning(text("请选择图片格式文件", "Select an image file"));
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning(text("头像图片不能超过 5MB", "Choose an image up to 5 MB"));
    return;
  }
  uploadingAvatar.value = true;
  try {
    const fd = new FormData();
    fd.append("file", file, file.name);
    const upRes = await userAPI.uploadFile(fd);
    const rawUrl = upRes?.data?.url;
    if (!upRes?.success || !rawUrl) {
      throw new Error(upRes?.msg || text("头像上传失败", "Photo upload failed"));
    }
    const fullUrl = new URL(rawUrl, window.location.origin).toString();
    const saveRes = await userAPI.changeMyAvatar(fullUrl);
    if (!saveRes?.success) {
      throw new Error(saveRes?.msg || text("更新头像失败", "Could not update photo"));
    }
    me.value.avatar = fullUrl;
    await userStore.fetchAndCacheUserInfo();
    ElMessage.success(text("头像已更新", "Photo updated"));
  } catch (e: unknown) {
    ElMessage.error(
      e instanceof Error ? e.message : text("头像更新失败", "Could not update photo")
    );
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
      ElMessage.success(text("个人资料已保存", "Profile saved"));
    } else {
      ElMessage.error((res as { msg?: string })?.msg || text("保存失败", "Unable to save changes"));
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
      ElMessage.success(text("密码已修改，请妥善保管新密码", "Password updated"));
    } else {
      ElMessage.error(
        (res as { msg?: string })?.msg || text("修改密码失败", "Could not change password")
      );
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
  ElMessage.success(text("第三方账号关联成功", "Account connected"));
  await loadAll(dirty.value);
};

const onBindProvider = (provider: string) => {
  const state = "bind:" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  bindState.value = state;
  const url = `/oauth2/${encodeURIComponent(provider)}/login?state=${encodeURIComponent(state)}`;
  oauthPopup?.close();
  // 不传 features 参数，在当前窗口旁的新标签页打开并保留 window.opener
  oauthPopup = window.open(url, "owl-oauth-bind");
  if (!oauthPopup) {
    bindState.value = "";
    ElMessage.warning(
      text("浏览器拦截了新标签页打开，请允许弹窗后重试", "Allow pop-ups and try again")
    );
  }
};

const onUnbindProvider = async (provider: string, name: string) => {
  try {
    await confirmation.confirm(
      text(`确认解除与「${name}」的关联吗？`, `Disconnect ${name}?`),
      text("解绑确认", "Disconnect account"),
      {
        type: "warning"
      }
    );
  } catch {
    return;
  }
  const res = await userAPI.unbindMyIdentity(provider);
  if (res?.success) {
    ElMessage.success(text("已解除关联", "Account disconnected"));
    await loadAll(dirty.value);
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
  <section class="profile-page" v-loading="loading">
    <header class="profile-heading">
      <h1>{{ text("个人中心", "Profile") }}</h1>
      <button type="button" @click="$router.push('/preferences')">
        <Icon name="setting" />{{ text("系统设置", "Settings") }}
      </button>
    </header>

    <div class="profile-grid">
      <aside class="profile-aside">
        <div class="cover" aria-hidden="true"><Hills /></div>
        <div class="profile-id">
          <el-upload
            action="#"
            :show-file-list="false"
            accept="image/*"
            :disabled="uploadingAvatar"
            :http-request="onAvatarUpload"
          >
            <div class="avatar-trigger" :title="text('更换头像', 'Change photo')">
              <el-avatar
                v-loading="uploadingAvatar"
                :size="82"
                :src="displayAvatar"
                :alt="text('更换头像', 'Change photo')"
              >
                {{ displayName.slice(0, 1).toUpperCase() }}
              </el-avatar>
              <span class="camera"><IconifyIconOffline :icon="Camera" /></span>
            </div>
          </el-upload>
          <div class="identity">
            <h2>{{ displayName }}</h2>
            <span v-if="me.username || userStore.username"
              >@{{ me.username || userStore.username }}</span
            >
            <div class="role-list" v-if="roleLabels.length">
              <span v-for="role in roleLabels" :key="role">{{ role }}</span>
            </div>
          </div>
        </div>

        <nav class="profile-nav" :aria-label="text('个人中心分区', 'Profile sections')">
          <button
            v-for="section in sections"
            :key="section.key"
            type="button"
            :aria-pressed="activeTab === section.key"
            :aria-controls="'profile-' + section.key"
            @click="activeTab = section.key"
          >
            <IconifyIconOffline :icon="section.icon" />
            {{ section.label }}
            <span class="count" v-if="section.key === 'identities'">{{ identities.length }}</span>
            <Icon class="chevron" name="next" />
          </button>
        </nav>
        <div class="organization" v-if="tenantName">
          <Icon name="building" />
          <span
            ><small>{{ text("当前空间", "Workspace") }}</small
            ><strong>{{ tenantName }}</strong></span
          >
        </div>
      </aside>

      <section class="profile-panel" :aria-label="activeSection.label">
        <header class="panel-heading">
          <span class="panel-symbol" :class="activeTab"
            ><IconifyIconOffline :icon="activeSection.icon"
          /></span>
          <h2>{{ activeSection.label }}</h2>
          <span v-if="activeTab === 'basic' && dirty" class="unsaved">{{
            text("未保存", "Unsaved")
          }}</span>
        </header>
        <el-form
          v-show="activeTab === 'basic'"
          id="profile-basic"
          ref="profileFormRef"
          :model="profileForm"
          :rules="profileRules"
          label-position="top"
          class="profile-form"
          @submit.prevent="onSaveProfile"
        >
          <el-form-item :label="text('用户昵称', 'Display name')" prop="nickname">
            <el-input
              v-model="profileForm.nickname"
              :placeholder="text('请输入昵称', 'Display name')"
              autocomplete="nickname"
            >
              <template #prefix><IconifyIconOffline :icon="User" /></template>
            </el-input>
          </el-form-item>
          <el-form-item :label="text('性别', 'Gender')">
            <el-segmented v-model="profileForm.sex" :options="sexOptions" />
          </el-form-item>
          <el-form-item :label="text('电子邮箱', 'Email')" prop="email">
            <el-input
              v-model="profileForm.email"
              :placeholder="text('请输入邮箱', 'Email address')"
              autocomplete="email"
              inputmode="email"
            >
              <template #prefix><IconifyIconOffline :icon="Mail" /></template>
            </el-input>
          </el-form-item>
          <el-form-item :label="text('手机号码', 'Phone number')" prop="phone">
            <el-input
              v-model="profileForm.phone"
              :placeholder="text('请输入手机号', 'Phone number')"
              autocomplete="tel"
              inputmode="tel"
            >
              <template #prefix><IconifyIconOffline :icon="Phone" /></template>
            </el-input>
          </el-form-item>
          <el-form-item class="full-row" :label="text('个人简介', 'About me')">
            <el-input
              v-model="profileForm.remark"
              type="textarea"
              :rows="4"
              maxlength="255"
              show-word-limit
              :placeholder="text('介绍一下自己吧', 'Write a short bio')"
            />
          </el-form-item>
          <div class="actions full-row">
            <OwlButton
              v-if="dirty"
              intent="reset"
              :disabled="savingProfile"
              @click="restoreProfile"
              >{{ text("撤销修改", "Discard changes") }}</OwlButton
            >
            <OwlButton intent="save" type="primary" :loading="savingProfile" native-type="submit">{{
              text("保存修改", "Save changes")
            }}</OwlButton>
          </div>
        </el-form>

        <el-form
          v-show="activeTab === 'security'"
          id="profile-security"
          ref="passwordFormRef"
          :model="passwordForm"
          :rules="passwordRules"
          label-position="top"
          class="profile-form password-form"
          @submit.prevent="onChangePassword"
        >
          <el-form-item
            class="full-row"
            :label="text('当前密码', 'Current password')"
            prop="oldPassword"
          >
            <el-input
              v-model="passwordForm.oldPassword"
              type="password"
              autocomplete="current-password"
              show-password
              :placeholder="text('请输入当前登录密码', 'Current password')"
            >
              <template #prefix><IconifyIconOffline :icon="Lock" /></template>
            </el-input>
          </el-form-item>
          <el-form-item :label="text('新密码', 'New password')" prop="newPassword">
            <el-input
              v-model="passwordForm.newPassword"
              type="password"
              autocomplete="new-password"
              show-password
              :placeholder="text('请输入 6 到 64 位新密码', '6 to 64 characters')"
            >
              <template #prefix><IconifyIconOffline :icon="Lock" /></template>
            </el-input>
          </el-form-item>
          <el-form-item :label="text('确认新密码', 'Confirm password')" prop="confirmPassword">
            <el-input
              v-model="passwordForm.confirmPassword"
              type="password"
              autocomplete="new-password"
              show-password
              :placeholder="text('请再次输入新密码', 'Repeat new password')"
            >
              <template #prefix><IconifyIconOffline :icon="Lock" /></template>
            </el-input>
          </el-form-item>
          <div class="actions full-row">
            <OwlButton
              intent="save"
              type="primary"
              :loading="savingPassword"
              native-type="submit"
              >{{ text("更新密码", "Update password") }}</OwlButton
            >
          </div>
        </el-form>

        <div v-show="activeTab === 'identities'" id="profile-identities">
          <el-empty
            v-if="!providers.length"
            :image-size="94"
            :description="text('暂未启用第三方登录', 'No sign-in providers are enabled')"
          />
          <div v-else class="identity-list">
            <div v-for="item in providers" :key="item.provider" class="identity-row">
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
                  <div v-if="boundMap.get(item.provider)" class="identity-row__sub is-bound">
                    {{ text("已关联", "Connected") }}
                    {{ boundMap.get(item.provider)?.nickname }}
                    {{ boundMap.get(item.provider)?.email }}
                  </div>
                  <div v-else class="identity-row__sub">{{ text("未关联", "Not linked") }}</div>
                </div>
              </div>
              <OwlButton
                v-if="boundMap.get(item.provider)"
                intent="unlink"
                type="danger"
                plain
                @click="onUnbindProvider(item.provider, item.name)"
              >
                {{ text("解除关联", "Disconnect") }}
              </OwlButton>
              <OwlButton
                v-else
                intent="link"
                type="primary"
                plain
                @click="onBindProvider(item.provider)"
              >
                {{ text("立即关联", "Connect") }}
              </OwlButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.profile-page {
  width: min(100%, 1140px);
  container: profile / inline-size;
  color: var(--ws-text);
  margin: 4px auto 30px;
  --profile-padding: clamp(22px, 2vw, 34px);
  h1,
  h2 {
    margin: 0;
    font-weight: 600;
  }
  h1 {
    font-size: 24px;
    letter-spacing: -0.025em;
  }
  h2 {
    font-size: 19px;
    line-height: 1.4;
  }
}
.profile-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 22px;
  button {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    border: 1px solid var(--ws-line);
    color: var(--ws-text);
    background: var(--ws-bg);
    padding: 7px 12px;
    border-radius: 7px;
    cursor: pointer;
    &:hover {
      color: var(--ws-link);
      background: var(--ws-tint);
    }
  }
}
.profile-grid {
  display: grid;
  grid-template-columns: clamp(250px, 26%, 294px) minmax(0, 1fr);
  gap: 22px;
  align-items: start;
}
.profile-aside,
.profile-panel {
  min-width: 0;
  background: var(--ws-bg);
  border: 1px solid var(--ws-line);
  border-radius: 14px;
  box-shadow: var(--ws-card-shadow);
}
.profile-aside {
  overflow: hidden;
}
.cover {
  height: 108px;
  overflow: hidden;
  position: relative;
  color: var(--ws-solid);
  background: var(--ws-cover);
  svg {
    position: absolute;
    right: clamp(-62px, -18%, -16px);
    bottom: 0;
    width: auto;
    height: 90%;
    max-width: none;
    mask-image: linear-gradient(to right, transparent, black 16%);
  }
}
.profile-id {
  padding: 0 22px 23px;
  margin-top: -43px;
  position: relative;
  .identity {
    margin-top: 12px;
    overflow-wrap: anywhere;
  }
  .identity > span {
    display: block;
    margin-top: 3px;
    font-size: 13px;
    color: var(--ws-muted);
  }
  :deep(.el-upload) {
    border-radius: 50%;
    display: flex;
    width: fit-content;
  }
  :deep(.el-upload:focus-visible) {
    outline: 2px solid var(--ws-link);
    outline-offset: 3px;
  }
}
.avatar-trigger {
  position: relative;
  display: grid;
  width: 82px;
  height: 82px;
  border-radius: 50%;
  box-shadow: 0 4px 12px #11244320;
  :deep(.el-avatar) {
    background: var(--ws-tint);
    color: var(--ws-link);
    border: 3px solid var(--ws-bg);
    font-size: 26px;
    font-weight: 600;
  }
  .camera {
    position: absolute;
    right: -1px;
    bottom: 1px;
    width: 27px;
    height: 27px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px solid var(--ws-bg);
    background: var(--owl-solid);
    color: #fff;
    font-size: 14px;
  }
}
.role-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
  span {
    background: var(--ws-tint);
    color: var(--ws-link);
    padding: 3px 8px;
    font-size: 12px;
    border-radius: 5px;
  }
}
.profile-nav {
  margin: 0 14px;
  padding: 14px 0;
  display: grid;
  gap: 5px;
  border-top: 1px solid var(--ws-line);
  button {
    display: flex;
    align-items: center;
    gap: 11px;
    min-height: 42px;
    padding: 0 12px;
    cursor: pointer;
    border-radius: 8px;
    font-size: 14px;
    text-align: left;
    color: var(--ws-text);
    background: transparent;
    > svg {
      flex: none;
      font-size: 18px;
      color: var(--ws-muted);
    }
    &:hover {
      background: var(--ws-soft);
    }
    &[aria-pressed="true"] {
      background: var(--ws-tint);
      font-weight: 600;
      color: var(--ws-link);
      svg {
        color: inherit;
      }
      .count {
        color: inherit;
        background: var(--ws-bg);
      }
    }
    .chevron {
      margin-left: auto;
      width: 15px;
      height: 15px;
    }
    .count {
      padding-inline: 6px;
      line-height: 19px;
      font-size: 12px;
      color: var(--ws-muted);
      border-radius: 5px;
      background: var(--ws-soft);
    }
  }
}
.organization {
  display: flex;
  align-items: center;
  gap: 11px;
  border-top: 1px solid var(--ws-line);
  margin: 0 14px;
  padding: 18px 8px;
  svg {
    color: var(--ws-link);
    width: 33px;
    height: 33px;
    padding: 7px;
    background: var(--ws-tint);
    border-radius: 8px;
  }
  span {
    display: grid;
    gap: 3px;
    overflow-wrap: anywhere;
  }
  small {
    font-size: 12px;
    color: var(--ws-muted);
  }
  strong {
    font-size: 13px;
    font-weight: 500;
  }
}
.profile-panel {
  padding: 0 var(--profile-padding);
  .panel-heading {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 23px 0;
    border-bottom: 1px solid var(--ws-line);
  }
  .panel-symbol {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    font-size: 20px;
    background: var(--ws-tint);
    color: var(--ws-link);
    border-radius: 10px;
    flex: none;
    &.security {
      color: var(--owl-stat-success);
      background: color-mix(in srgb, currentColor 10%, transparent);
    }
    &.identities {
      color: var(--owl-stat-category);
      background: color-mix(in srgb, currentColor 10%, transparent);
    }
  }
  .unsaved {
    margin-left: auto;
    font-size: 12px;
    color: var(--owl-stat-warning);
  }
}
.profile-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding-top: 26px;
  gap: 24px;
  align-items: start;
  .el-form-item {
    min-width: 0;
    margin: 0;
  }
  :deep(.el-form-item__label) {
    color: var(--ws-text);
    font-size: 14px;
    font-weight: 500;
    margin-bottom: 9px;
  }
  :deep(.el-form-item__error) {
    position: static;
    flex-basis: 100%;
    padding-top: 6px;
    line-height: 1.4;
  }
  :deep(.el-input__wrapper) {
    min-height: 42px;
    border-radius: 8px;
    padding-inline: 13px;
  }
  :deep(.el-input__prefix) {
    font-size: 17px;
  }
  :deep(.el-input__inner) {
    min-width: 0;
  }
  :deep(.el-textarea) {
    --el-input-border-radius: 8px;
  }
  :deep(.el-textarea__inner) {
    padding: 11px 14px 24px;
    resize: vertical;
    border-radius: var(--el-input-border-radius);
  }
  :deep(.el-input__count) {
    right: 12px;
    bottom: 6px;
    color: var(--ws-muted);
  }
  .el-segmented {
    width: 100%;
    min-height: 42px;
    background: var(--ws-soft);
    padding: 4px;
    --el-border-radius-base: 8px;
    --el-segmented-item-selected-color: var(--ws-link);
    --el-segmented-item-selected-bg-color: var(--ws-bg);
    :deep(.el-segmented__item-selected) {
      box-shadow: 0 1px 4px #181d321a;
    }
  }
}
.full-row {
  grid-column: 1/-1;
}
.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  padding: 20px 0 23px;
  border-top: 1px solid var(--ws-line);
  .el-button {
    height: 37px;
    margin: 0;
    padding: 0 18px;
  }
}
.identity-list {
  padding: 8px 0;
}
@media (prefers-reduced-motion: no-preference) {
  html:not(.ws-reduce) .profile-panel > :not(header) {
    animation: profile-arrive 0.42s cubic-bezier(0.22, 0.8, 0.3, 1);
  }
  .profile-nav button {
    transition:
      color 0.25s,
      background-color 0.25s;
  }
  .avatar-trigger .camera {
    transition: transform 0.35s ease;
  }
  .avatar-trigger:hover .camera {
    transform: scale(1.09);
  }
  @keyframes profile-arrive {
    from {
      opacity: 0;
      translate: 0 5px;
    }
    to {
      opacity: 1;
      translate: 0 0;
    }
  }
}
@container profile (max-width:870px) {
  .profile-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
  .cover {
    height: 80px;
  }
  .profile-id {
    margin-top: -34px;
    display: flex;
    align-items: flex-end;
    gap: 16px;
    padding-bottom: 14px;
  }
  .profile-id .identity {
    margin-top: 36px;
  }
  .profile-nav {
    display: flex;
    gap: 6px;
    padding: 9px 0;
    overflow-x: auto;
  }
  .profile-nav button {
    flex: none;
    min-height: 37px;
    padding: 0 12px;
    gap: 7px;
  }
  .profile-nav button .chevron,
  .organization {
    display: none;
  }
}
@container profile (max-width:600px) {
  .profile-heading {
    margin: 0 0 14px;
  }
  .profile-heading h1 {
    font-size: 21px;
  }
  .profile-id {
    padding: 0 14px 14px;
    gap: 12px;
  }
  .profile-id h2 {
    font-size: 17px;
  }
  .profile-id .identity {
    min-width: 0;
    flex: 1;
  }
  .profile-nav {
    margin: 0 9px;
    gap: 4px;
  }
  .profile-nav button {
    flex: 1 0 auto;
    font-size: 13px;
    justify-content: center;
    padding: 0 6px;
  }
  .profile-nav button > svg {
    display: none;
  }
  .profile-panel {
    --profile-padding: 16px;
  }
  .profile-panel .panel-heading {
    padding: 15px 0;
  }
  .profile-panel .panel-heading h2 {
    font-size: 17px;
  }
  .profile-form {
    grid-template-columns: minmax(0, 1fr);
    padding-top: 18px;
    gap: 18px;
  }
  .actions {
    padding: 16px 0;
  }
  .actions .el-button {
    flex: 1;
  }
  .identity-row {
    flex-wrap: wrap;
  }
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

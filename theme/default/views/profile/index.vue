<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import type { FormInstance, FormRules, UploadRequestOptions } from "element-plus";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  userAPI,
  type BoundIdentity,
  type OAuthProvider,
  type UserInfo
} from "@bit-labs.cn/owl-ui/api/user";
import { useUserStoreHook } from "@bit-labs.cn/owl-ui/store/modules/user";
import Github from "@iconify-icons/ri/github-fill";
import Google from "@iconify-icons/ri/google-fill";
import Gitee from "@iconify-icons/ri/git-branch-fill";
import Camera from "@iconify-icons/ri/camera-line";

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

const profileFormRef = ref<FormInstance>();
const profileForm = reactive({
  nickname: "",
  email: "",
  phone: "",
  sex: 0,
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
  () => me.value.avatar || userStore.avatar || ""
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
      profileForm.sex = Number(meRes.data.sex ?? 0);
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
  if (!profileFormRef.value) return;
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
  if (!passwordFormRef.value) return;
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
  <div v-loading="loading" class="profile-page p-4">
    <div class="profile-grid">
      <el-card shadow="never" class="profile-summary">
        <div class="profile-avatar-wrap">
          <el-upload
            action="#"
            :show-file-list="false"
            accept="image/*"
            :http-request="onAvatarUpload"
          >
            <div class="profile-avatar-trigger" :class="{ 'is-loading': uploadingAvatar }">
              <el-avatar :size="92" :src="displayAvatar">
                {{ (me.nickname || me.username || "U").slice(0, 1).toUpperCase() }}
              </el-avatar>
              <div class="profile-avatar-mask">
                <IconifyIconOffline :icon="Camera" />
                <span>更换头像</span>
              </div>
            </div>
          </el-upload>
          <div class="profile-summary__name">
            {{ me.nickname || me.username || userStore.username }}
          </div>
          <div class="profile-summary__user">@{{ me.username || userStore.username }}</div>
          <div v-if="roleLabels.length" class="profile-summary__roles">
            <el-tag v-for="r in roleLabels" :key="r" size="small" effect="plain">
              {{ r }}
            </el-tag>
          </div>
        </div>

        <el-divider />

        <div class="profile-meta-list">
          <div class="profile-meta-item">
            <span class="label">邮箱</span>
            <span class="value">{{ me.email || "未绑定" }}</span>
          </div>
          <div class="profile-meta-item">
            <span class="label">手机号</span>
            <span class="value">{{ me.phone || "未绑定" }}</span>
          </div>
          <div class="profile-meta-item">
            <span class="label">已关联三方</span>
            <span class="value">{{ identities.length }} 个</span>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="profile-main">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="基本资料" name="basic">
            <el-form
              ref="profileFormRef"
              :model="profileForm"
              :rules="profileRules"
              label-width="92px"
              class="profile-form"
            >
              <el-form-item label="登录账号">
                <el-input :model-value="me.username || userStore.username" disabled />
              </el-form-item>
              <el-form-item label="用户昵称" prop="nickname">
                <el-input v-model="profileForm.nickname" placeholder="请输入昵称" />
              </el-form-item>
              <el-form-item label="电子邮箱" prop="email">
                <el-input v-model="profileForm.email" placeholder="请输入邮箱" />
              </el-form-item>
              <el-form-item label="手机号码" prop="phone">
                <el-input v-model="profileForm.phone" placeholder="请输入手机号" />
              </el-form-item>
              <el-form-item label="性别">
                <el-radio-group v-model="profileForm.sex">
                  <el-radio :value="0">保密</el-radio>
                  <el-radio :value="1">男</el-radio>
                  <el-radio :value="2">女</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="个人简介">
                <el-input
                  v-model="profileForm.remark"
                  type="textarea"
                  :rows="3"
                  maxlength="255"
                  show-word-limit
                  placeholder="介绍一下自己吧"
                />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="savingProfile" @click="onSaveProfile">
                  保存基本资料
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <el-tab-pane label="修改密码" name="security">
            <el-form
              ref="passwordFormRef"
              :model="passwordForm"
              :rules="passwordRules"
              label-width="100px"
              class="profile-form"
            >
              <el-form-item label="当前密码" prop="oldPassword">
                <el-input
                  v-model="passwordForm.oldPassword"
                  type="password"
                  show-password
                  placeholder="请输入当前登录密码"
                />
              </el-form-item>
              <el-form-item label="新密码" prop="newPassword">
                <el-input
                  v-model="passwordForm.newPassword"
                  type="password"
                  show-password
                  placeholder="请输入 6-64 位新密码"
                />
              </el-form-item>
              <el-form-item label="确认新密码" prop="confirmPassword">
                <el-input
                  v-model="passwordForm.confirmPassword"
                  type="password"
                  show-password
                  placeholder="请再次输入新密码"
                />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="savingPassword" @click="onChangePassword">
                  更新密码
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <el-tab-pane label="关联三方账号" name="identities">
            <div class="identity-tip">
              绑定第三方账号后，可使用任意已关联方式一键登录管理后台与统一认证平台。
            </div>
            <div v-if="providers.length === 0" class="py-8 text-center text-sm text-gray-400">
              当前未启用任何外部第三方登录提供方
            </div>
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
                    <div v-if="boundMap.get(item.provider)" class="identity-row__sub is-bound">
                      已绑定：{{
                        boundMap.get(item.provider)?.nickname ||
                        boundMap.get(item.provider)?.provider_user_id
                      }}
                      <span v-if="boundMap.get(item.provider)?.email">
                        ({{ boundMap.get(item.provider)?.email }})
                      </span>
                    </div>
                    <div v-else class="identity-row__sub">未绑定</div>
                  </div>
                </div>
                <div>
                  <el-button
                    v-if="boundMap.get(item.provider)"
                    type="danger"
                    plain
                    size="small"
                    @click="onUnbindProvider(item.provider, item.name)"
                  >
                    解除关联
                  </el-button>
                  <el-button
                    v-else
                    type="primary"
                    plain
                    size="small"
                    @click="onBindProvider(item.provider)"
                  >
                    立即关联
                  </el-button>
                </div>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}

.profile-avatar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-top: 8px;
}

.profile-avatar-trigger {
  position: relative;
  display: inline-flex;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
}

.profile-avatar-mask {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  background: rgba(15, 23, 42, 0.56);
  color: #fff;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.profile-avatar-trigger:hover .profile-avatar-mask,
.profile-avatar-trigger.is-loading .profile-avatar-mask {
  opacity: 1;
}

.profile-summary__name {
  margin-top: 14px;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.profile-summary__user {
  margin-top: 4px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.profile-summary__roles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}

.profile-meta-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.profile-meta-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;

  .label {
    color: var(--el-text-color-secondary);
  }

  .value {
    color: var(--el-text-color-primary);
    font-weight: 500;
  }
}

.profile-form {
  max-width: 520px;
  padding-top: 8px;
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
  padding: 16px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.identity-row:last-child {
  border-bottom: 0;
}

.identity-row__left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.identity-row__icon {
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

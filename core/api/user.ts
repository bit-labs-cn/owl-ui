import { http } from "@bit-labs.cn/owl-ui/utils/http";
import type { Result, ResultTable } from "./commonType";

export type LoginCaptchaAnswer = {
  captchaId: string;
  x?: number;
  y?: number;
  angle?: number;
  points?: Array<{ index: number; x: number; y: number }>;
};

export type CaptchaConfig = {
  enabled: boolean;
  type: string;
  mode: string;
};

export type CaptchaConfigResult = {
  success: boolean;
  data: CaptchaConfig;
};

export type CaptchaGenerateData = SlideCaptchaData & {
  captchaId: string;
  masterImage: string;
  thumbImage?: string;
  tileImage?: string;
};

export type LoginParams = {
  username: string;
  password: string;
  tenantCode?: string;
  deviceId?: string;
  captcha?: LoginCaptchaAnswer;
};

export type OAuthProvider = {
  provider: string;
  name: string;
};

export type OAuthProviderResult = {
  success: boolean;
  data?: OAuthProvider[];
};

export type OAuthPendingView = {
  provider: string;
  providerName: string;
  nickname: string;
  email?: string;
  phone?: string;
  matchedBy?: string;
  matchedHint?: string;
  matchedEmailHint?: string;
  matchedPhoneHint?: string;
  hasMatchedEmail?: boolean;
  hasMatchedPhone?: boolean;
  prefillAccount?: string;
};

export type OAuthPendingResult = {
  success: boolean;
  msg?: string;
  data?: OAuthPendingView;
};

export type OAuthPendingSendCodeParams = {
  pendingToken: string;
  account: string;
  captcha?: LoginCaptchaAnswer;
};

export type OAuthPendingBindParams = {
  pendingToken: string;
  account: string;
  method: "code" | "password";
  code?: string;
  password?: string;
  rememberMe?: boolean;
};

export type OAuthPendingCreateParams = {
  pendingToken: string;
  rememberMe?: boolean;
};

export type UserTenantOption = {
  code: string;
  name: string;
  isPlatform?: boolean;
  isAdmin?: boolean;
  isDelegated?: boolean;
};

export type MyTenantsResult = {
  success: boolean;
  data: {
    currentTenantId: string;
    isSuperAdmin?: boolean;
    tenants: Array<UserTenantOption>;
  };
};

export type UserResult = {
  success: boolean;
  msg?: string;
  data: {
    /** 头像 */
    avatar?: string;
    /** 用户名 */
    username?: string;
    /** 昵称 */
    nickname?: string;
    /** 当前租户 ID */
    tenantId?: string;
    /** 是否平台管理员（唯一内置超管） */
    isSuperAdmin?: boolean;
    /** 是否当前租户超级管理员 */
    isTenantAdmin?: boolean;
    /** 当前登录用户的角色 */
    roles?: Array<string>;
    /** 按钮级别权限 */
    permissions?: Array<string>;
    /** 是否需要验证码 */
    needCaptcha?: boolean;
    /** 验证码类型 */
    captchaType?: string;
    /** `token` */
    accessToken?: string;
    mfaRequired?: boolean;
    mfaTicket?: string;
    tenantRequired?: boolean;
    tenantTicket?: string;
    tenants?: Array<UserTenantOption>;
    /** 用于调用刷新`accessToken`的接口时所需的`token` */
    refreshToken?: string;
    /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
    expires?: Date;
  };
};

export type SlideCaptchaData = {
  captchaId: string;
  masterImage: string;
  tileImage: string;
  tileY: number;
  tileWidth: number;
  tileHeight: number;
};

export type CaptchaGenerateResult = {
  success: boolean;
  data: CaptchaGenerateData;
};

export type RefreshTokenResult = {
  success: boolean;
  data: {
    /** `token` */
    accessToken: string;
    /** 用于调用刷新`accessToken`的接口时所需的`token` */
    refreshToken: string;
    /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
    expires: Date;
  };
};

export type UserInfo = {
  tenantId?: string;
  /** 用户ID */
  id?: number | string;
  /** 头像 */
  avatar?: string;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 邮箱 */
  email?: string;
  /** 联系电话 */
  phone?: string;
  /** 性别 0未知 1男 2女 */
  sex?: number;
  /** 简介 */
  remark?: string;
  /** 简介 */
  description?: string;
  /** 是否平台管理员（唯一内置超管） */
  isSuperAdmin?: boolean;
  /** 是否当前租户超级管理员 */
  isTenantAdmin?: boolean;
  /** 角色 */
  roles?: Array<{ id?: number | string; name?: string } | string>;
};

export type UpdateMyProfileParams = {
  nickname: string;
  email?: string;
  phone?: string;
  sex?: number;
  remark?: string;
};

export type ChangeMyPasswordParams = {
  oldPassword: string;
  newPassword: string;
};

export type BoundIdentity = {
  id: number | string;
  provider: string;
  provider_user_id: string;
  email?: string;
  nickname?: string;
};

export type UserInfoResult = {
  success: boolean;
  data: UserInfo;
};

export type UserPermissionsResult = {
  success: boolean;
  data: Array<string>;
};

class UserAPI {
  /** 登录 */
  login = (data?: LoginParams) => {
    const { tenantCode, ...credentials } = data ?? {};
    return http.request<UserResult>(
      "post",
      "/api/v1/users/login",
      { data: credentials, headers: tenantCode ? { "X-Tenant-Code": tenantCode } : undefined },
      { silentMessage: true }
    );
  };
  verifyMFA = (ticket: string, code: string, tenantCode?: string) => {
    return http.request<UserResult>(
      "post",
      "/api/v1/users/mfa/verify",
      { data: { ticket, code }, headers: tenantCode ? { "X-Tenant-Code": tenantCode } : undefined },
      { silentMessage: true }
    );
  };
  selectTenant = (ticket: string, tenantCode: string) => {
    return http.request<UserResult>(
      "post",
      "/api/v1/users/tenant/select",
      { data: { ticket, tenantCode } },
      { silentMessage: true }
    );
  };
  getMyTenants = () => {
    return http.request<MyTenantsResult>(
      "get",
      "/api/v1/users/me/tenants",
      {},
      { silentMessage: true }
    );
  };
  switchTenant = (tenantCode: string) => {
    return http.request<UserResult>(
      "post",
      "/api/v1/users/me/switch-tenant",
      { data: { tenantCode } }
    );
  };
  /** 已启用的第三方登录 */
  getOAuthProviders = () => {
    return http.request<OAuthProviderResult>(
      "get",
      "/oauth2/providers",
      {},
      { silentMessage: true, silentError: true }
    );
  };
  /** 查询第三方登录待绑定会话信息 */
  getOAuthPending = (token: string) => {
    return http.request<OAuthPendingResult>(
      "get",
      `/api/v1/oauth/pending/${encodeURIComponent(token)}`,
      {},
      { silentMessage: true }
    );
  };
  /** 发送第三方绑定验证码 */
  sendOAuthBindCode = (data: OAuthPendingSendCodeParams) => {
    return http.request<Result>(
      "post",
      "/api/v1/oauth/pending/send-bind-code",
      { data },
      { silentMessage: true }
    );
  };
  /** 验证并绑定已有账号 */
  bindOAuthPending = (data: OAuthPendingBindParams) => {
    return http.request<UserResult>(
      "post",
      "/api/v1/oauth/pending/bind",
      { data },
      { silentMessage: true }
    );
  };
  /** 不绑定，使用第三方信息快速创建新账号 */
  createOAuthPending = (data: OAuthPendingCreateParams) => {
    return http.request<UserResult>(
      "post",
      "/api/v1/oauth/pending/create",
      { data },
      { silentMessage: true }
    );
  };
  /** 获取验证码配置（captcha.yaml） */
  getCaptchaConfig = () => {
    return http.request<CaptchaConfigResult>(
      "get",
      "/api/v1/captcha/config",
      {},
      { silentMessage: true }
    );
  };
  /** 生成验证码（type 省略时使用服务端 captcha.yaml 配置） */
  generateCaptcha = (type?: string) => {
    return http.request<CaptchaGenerateResult>(
      "post",
      "/api/v1/captcha/generate",
      { data: type ? { type } : {} },
      { silentMessage: true }
    );
  };
  /** 刷新 token */
  refreshTokenApi = (data?: object) => {
    return http.request<RefreshTokenResult>("post", "/refresh-token", {
      data
    }, { silentMessage: true });
  };
  /** 获取当前用户路由菜单。app 为逗号分隔的子系统名，如 user,sms；空则返回全部。 */
  getAsyncRoutes = (app?: string) => {
    return http.request<Result>(
      "get",
      "/api/v1/users/me/menus",
      { params: app ? { app } : {} },
      { silentMessage: true }
    );
  };
  /** 获取当前用户权限（按钮级） */
  getMyPermissions = () => {
    return http.request<UserPermissionsResult>("get", "/api/v1/users/me/permissions", {}, { silentMessage: true });
  };
  /** 获取当前用户信息（含头像） */
  getMe = (accessToken?: string) => {
    return http.request<UserInfoResult>("get", "/api/v1/users/me", {}, {
      silentMessage: true,
      ...(accessToken && { headers: { Authorization: "Bearer " + accessToken } })
    });
  };
  /** 更新当前用户个人资料 */
  updateMe = (data: UpdateMyProfileParams) => {
    return http.request<UserInfoResult>("put", "/api/v1/users/me", { data }, { silentMessage: true });
  };
  /** 修改当前用户头像 */
  changeMyAvatar = (avatar: string) => {
    return http.request<Result>("put", "/api/v1/users/me/avatar", { data: { avatar } }, { silentMessage: true });
  };
  /** 上传头像文件 */
  uploadFile = (data: FormData) => {
    return http.request<{ success: boolean; msg?: string; data?: { url?: string } }>(
      "post",
      "/api/v1/files/upload",
      { data },
      {
        headers: { "Content-Type": "multipart/form-data" },
        silentMessage: true
      }
    );
  };
  /** 修改当前用户密码 */
  changeMyPassword = (data: ChangeMyPasswordParams) => {
    return http.request<Result>("put", "/api/v1/users/me/password", { data }, { silentMessage: true });
  };
  /** 获取当前用户已绑定的第三方身份 */
  getMyIdentities = () => {
    return http.request<{ success: boolean; data?: BoundIdentity[] }>(
      "get",
      "/api/v1/users/me/identities",
      {},
      { silentMessage: true }
    );
  };
  /** 解绑当前用户的第三方身份 */
  unbindMyIdentity = (provider: string) => {
    return http.request<Result>(
      "delete",
      `/api/v1/users/me/identities/${encodeURIComponent(provider)}`,
      {},
      { silentMessage: true }
    );
  };
  /** 获取个人信息（遗留） */
  getMine = (data?: object) => {
    return http.request<UserInfoResult>("get", "/mine", { data }, { silentMessage: true });
  };
  /** 获取个人安全日志 */
  getMineLogs = (data?: object) => {
    return http.request<ResultTable>("get", "/mine-logs", { data }, { silentMessage: true });
  };
}

export const userAPI = new UserAPI();

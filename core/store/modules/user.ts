import {
  currentAccountKey, forgetAccount, onAccountChange, readAccount, selectAccount
} from "@bit-labs.cn/owl-ui/utils/browserAccounts";
import { accountStorage, tabAccountsEnabled } from "@bit-labs.cn/owl-ui/utils/accountStorage";
import { defineStore } from "pinia";
import {
  type userType,
  store,
  router,
  resetRouter,
  routerArrays
} from "../utils";
import { type UserInfo, type LoginParams, type RefreshTokenResult, type UserTenantOption, userAPI } from "@bit-labs.cn/owl-ui/api/user";
import { useMultiTagsStoreHook } from "./multiTags";
import { removeDynamicRoutes } from "@bit-labs.cn/owl-ui/router/utils";
import { subAppPortal } from "@bit-labs.cn/owl-ui/router/subAppPortal";
import { type DataInfo, setToken, removeToken, userKey } from "@bit-labs.cn/owl-ui/utils/auth";

const PERMISSIONS_CACHE_KEY = "user-permissions-cache";
const ACCESS_TOKEN_KEY = "access-token";
const PERMISSIONS_CACHE_TTL = 24 * 60 * 60 * 1000;

type PermissionsCache = {
  permissions: Array<string>;
  expiresAt: number;
};

function getCachedPermissions(): Array<string> {
  const permissionsCache = accountStorage().getItem<PermissionsCache>(PERMISSIONS_CACHE_KEY);
  if (!permissionsCache) {
    return accountStorage().getItem<DataInfo<number>>(userKey)?.permissions ?? [];
  }
  if (permissionsCache.expiresAt <= Date.now()) {
    accountStorage().removeItem(PERMISSIONS_CACHE_KEY);
    return [];
  }
  return permissionsCache.permissions;
}

function accessTokenExpires(token: string): Date {
  try {
    const payload = token.split(".")[1];
    if (!payload) throw new Error("empty");
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    const json = JSON.parse(atob(padded));
    if (typeof json.exp === "number") return new Date(json.exp * 1000);
  } catch {
    // 令牌没有标准过期时间时，按两小时处理。
  }
  return new Date(Date.now() + 2 * 60 * 60 * 1000);
}

function isPermissionsCacheValid(): boolean {
  const permissionsCache = accountStorage().getItem<PermissionsCache>(PERMISSIONS_CACHE_KEY);
  return !!permissionsCache && permissionsCache.expiresAt > Date.now();
}

export const useUserStore = defineStore({
  id: "pure-user",
  state: (): userType => ({
    // 头像
    avatar: accountStorage().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    // 用户名
    username: accountStorage().getItem<DataInfo<number>>(userKey)?.username ?? "",
    // 昵称
    nickname: accountStorage().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    // 页面级别权限
    roles: accountStorage().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    // 按钮级别权限
    permissions: getCachedPermissions(),
    // 已加入的租户列表与当前租户
    tenants: [],
    currentTenantId: "",
    isSuperAdmin: Boolean((accountStorage().getItem<DataInfo<number>>(userKey) as any)?.isSuperAdmin),
    isTenantAdmin: Boolean((accountStorage().getItem<DataInfo<number>>(userKey) as any)?.isTenantAdmin),
    // 前端生成的验证码（按实际需求替换）
    verifyCode: "",
    // 判断登录页面显示哪个组件（0：登录（默认）、1：手机登录、2：二维码登录、3：注册、4：忘记密码）
    currentPage: 0,
    // 是否勾选了登录页的免登录
    isRemembered: false,
    // 登录页的免登录存储几天，默认7天
    loginDay: 7
  }),
  actions: {
    /** 存储头像 */
    SET_AVATAR(avatar: string) {
      this.avatar = avatar;
    },
    /** 存储用户名 */
    SET_USERNAME(username: string) {
      this.username = username;
    },
    /** 存储昵称 */
    SET_NICKNAME(nickname: string) {
      this.nickname = nickname;
    },
    /** 存储角色 */
    SET_ROLES(roles: Array<string>) {
      this.roles = roles;
    },
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>) {
      this.permissions = permissions;
    },
    /** 存储当前租户与租户列表 */
    SET_TENANTS(currentTenantId: string, tenants: Array<UserTenantOption>) {
      this.currentTenantId = currentTenantId;
      this.tenants = tenants;
    },
    /** 存储平台/租户管理员身份标记 */
    SET_ADMIN_FLAGS(isSuperAdmin: boolean, isTenantAdmin: boolean) {
      this.isSuperAdmin = isSuperAdmin;
      this.isTenantAdmin = isTenantAdmin;
    },
    /** 拉取当前用户已加入的租户列表 */
    async fetchMyTenants() {
      try {
        const key = currentAccountKey();
        const res = await userAPI.getMyTenants();
        if (currentAccountKey() !== key) return;
        if (!res?.success || !res.data) return;
        this.SET_TENANTS(res.data.currentTenantId ?? "", res.data.tenants ?? []);
        if (res.data.isSuperAdmin !== undefined) {
          this.isSuperAdmin = Boolean(res.data.isSuperAdmin);
          const userInfo = accountStorage().getItem<DataInfo<number>>(userKey);
          if (userInfo) {
            accountStorage().setItem(userKey, {
              ...userInfo,
              isSuperAdmin: this.isSuperAdmin
            });
          }
        }
      } catch {
        // 忽略租户列表加载失败
      }
    },
    /** 在已登录会话中切换到另一个已加入的租户 */
    async switchTenant(tenantId: string) {
      const res = await userAPI.switchTenant(tenantId);
      if (!res?.success || !res.data?.accessToken) {
        return false;
      }
      const accessToken = res.data.accessToken;
      if (tabAccountsEnabled()) {
        await this.loginByToken(accessToken);
        return true;
      }
      setToken({
        accessToken,
        refreshToken: "",
        expires: accessTokenExpires(accessToken)
      });
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      accountStorage().removeItem(PERMISSIONS_CACHE_KEY);
      subAppPortal.clearRouteCache();
      removeDynamicRoutes();
      useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
      resetRouter();
      await this.fetchAndCachePermissions();
      await this.fetchAndCacheUserInfo();
      await this.fetchMyTenants();
      return true;
    },
    /** 拉取并缓存权限（1天） */
    async fetchAndCachePermissions() {
      try {
        const key = currentAccountKey();
        const permissionsRes = await userAPI.getMyPermissions();
        if (currentAccountKey() !== key) return;
        if (!permissionsRes?.success) return;
        const permissions = permissionsRes.data ?? [];
        this.SET_PERMS(permissions);
        accountStorage().setItem(PERMISSIONS_CACHE_KEY, {
          permissions,
          expiresAt: Date.now() + PERMISSIONS_CACHE_TTL
        });
        const userInfo = accountStorage().getItem<DataInfo<number>>(userKey);
        if (userInfo) {
          accountStorage().setItem(userKey, {
            ...userInfo,
            permissions
          });
        }
      } catch {
        // 权限接口异常时不阻断登录流程
      }
    },
    /** 拉取当前用户信息（含头像）并写入 store / localStorage */
    async fetchAndCacheUserInfo() {
      const key = currentAccountKey();
      try {
        const meRes = await userAPI.getMe();
        if (!meRes?.success || !meRes.data || key !== currentAccountKey()) return;
        this.applyUserInfo(meRes.data);
        const account = tabAccountsEnabled() && readAccount();
        if (account) {
          selectAccount({ ...account, username: this.username ?? account.username,
            nickname: this.nickname ?? "", avatar: this.avatar ?? "" });
        }
      } catch {
        // 资料刷新失败时保留已登录账号。
      }
    },
    applyUserInfo(profile: UserInfo) {
      const { avatar, username, nickname, isSuperAdmin, isTenantAdmin } = profile;
      if (avatar !== undefined) this.SET_AVATAR(avatar ?? "");
      if (username) this.SET_USERNAME(username);
      if (nickname !== undefined) this.SET_NICKNAME(nickname ?? "");
      this.SET_ADMIN_FLAGS(Boolean(isSuperAdmin), Boolean(isTenantAdmin));
      const userInfo = accountStorage().getItem<DataInfo<number>>(userKey);
      if (userInfo) {
        accountStorage().setItem(userKey, {
          ...userInfo,
          tenantId: profile.tenantId ?? "",
          avatar: avatar ?? userInfo.avatar ?? "",
          username: username ?? userInfo.username ?? "",
          nickname: nickname ?? userInfo.nickname ?? "",
          isSuperAdmin: Boolean(isSuperAdmin),
          isTenantAdmin: Boolean(isTenantAdmin)
        });
      }
    },
    /** 缓存过期时自动刷新权限 */
    async ensurePermissionsFresh() {
      if (isPermissionsCacheValid()) return;
      await this.fetchAndCachePermissions();
    },
    /** 存储前端生成的验证码 */
    SET_VERIFYCODE(verifyCode: string) {
      this.verifyCode = verifyCode;
    },
    /** 存储登录页面显示哪个组件 */
    SET_CURRENTPAGE(value: number) {
      this.currentPage = value;
    },
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean) {
      this.isRemembered = bool;
    },
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number) {
      this.loginDay = Number(value);
    },
    /** 新登录与切换共用初始化流程。资料验证失败时保留原账号。 */
    async loginByToken(accessToken: string, selectedKey?: string) {
      const expires = accessTokenExpires(accessToken);
      if (expires.getTime() <= Date.now()) throw new Error("登录已过期");
      let profile: UserInfo | undefined;
      if (tabAccountsEnabled()) {
        const result = await userAPI.getMe(accessToken);
        profile = result.data;
        if (!result.success || !profile?.username) throw new Error("账号资料加载失败");
        const key = String(profile.id ?? profile.username);
        if (selectedKey && (selectedKey !== key || readAccount(key)?.accessToken !== accessToken)) {
          throw new Error("账号登录状态已变化");
        }
        selectAccount({
          key, username: profile.username, nickname: profile.nickname ?? "",
          avatar: profile.avatar ?? "", accessToken, refreshToken: "", expires: expires.getTime()
        });
        this.clearAccount();
      } else {
        localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      }
      setToken({ accessToken, refreshToken: "", expires });
      if (profile) this.applyUserInfo(profile);
      else await this.fetchAndCacheUserInfo();
      await Promise.all([this.fetchAndCachePermissions(), this.fetchMyTenants()]);
      if (profile && readAccount()?.accessToken !== accessToken) throw new Error("账号登录状态已变化");
    },
    async loginByUsername(data: LoginParams) {
      const result = await userAPI.login(data);
      if (result.success && result.data?.accessToken) {
        await this.loginByToken(result.data.accessToken);
      }
      return result;
    },
    /** 仅在新账号验证完成或明确退出后清理当前标签页。 */
    clearAccount() {
      this.avatar = "";
      this.nickname = "";
      this.username = "";
      this.roles = [];
      this.permissions = [];
      this.tenants = [];
      this.currentTenantId = "";
      this.isSuperAdmin = false;
      this.isTenantAdmin = false;
      accountStorage().removeItem(PERMISSIONS_CACHE_KEY);
      accountStorage().removeItem(ACCESS_TOKEN_KEY);
      subAppPortal.clear();
      subAppPortal.clearRouteCache();
      removeDynamicRoutes();
      accountStorage().removeItem(userKey);
      useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
      resetRouter();
    },
    logOut() {
      if (tabAccountsEnabled()) forgetAccount(currentAccountKey());
      removeToken();
      this.clearAccount();
      return router.replace("/login");
    },
    /** 刷新`token` */
    async handRefreshToken(data) {
      return new Promise<RefreshTokenResult>((resolve, reject) => {
        userAPI
          .refreshTokenApi(data)
          .then(data => {
            if (data) {
              setToken(data.data);
              resolve(data);
            }
          })
          .catch(error => {
            reject(error);
          });
      });
    }
  }
});

export function useUserStoreHook() {
  return useUserStore(store);
}

/** 同源标签页删除账号时，同步清理使用该账号的页面。 */
export function listenForAccountLogout() {
  if (!tabAccountsEnabled()) return;
  return onAccountChange(key => {
    const current = currentAccountKey();
    if (!current || (key !== null && key !== current)) return;
    if (!readAccount(current)) void useUserStoreHook().logOut();
  });
}

import { clearAccountPointer, readAccount, selectAccount } from "./browserAccounts";
import { accountStorage, tabAccountsEnabled } from "@bit-labs.cn/owl-ui/utils/accountStorage";
import Cookies from "js-cookie";
import { useUserStoreHook } from "@bit-labs.cn/owl-ui/store/modules/user";
import { isString, isIncludeAllChildren } from "@pureadmin/utils";

export interface DataInfo<T> {
  tenantId?: string;
  /** token */
  accessToken: string;
  /** `accessToken`的过期时间（时间戳） */
  expires: T;
  /** 用于调用刷新accessToken的接口时所需的token */
  refreshToken: string;
  /** 头像 */
  avatar?: string;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 当前登录用户的角色 */
  roles?: Array<string>;
  /** 当前登录用户的按钮级别权限 */
  permissions?: Array<string>;
}

export const userKey = "user-info";
export const TokenKey = "authorized-token";
/**
 * 通过`multiple-tabs`是否在`cookie`中，判断用户是否已经登录系统，
 * 从而支持多标签页打开已经登录的系统后无需再登录。
 * 浏览器完全关闭后`multiple-tabs`将自动从`cookie`中销毁，
 * 再次打开浏览器需要重新登录系统
 * */
export const multipleTabsKey = "multiple-tabs";

/** 获取`token` */
export function getToken(): DataInfo<number> {
  if (tabAccountsEnabled()) return readAccount();
  // 此处与`TokenKey`相同，此写法解决初始化时`Cookies`中不存在`TokenKey`报错
  return Cookies.get(TokenKey)
    ? JSON.parse(Cookies.get(TokenKey))
    : accountStorage().getItem(userKey);
}

/**
 * 多账号模式按标签页指针读取登录凭证，权限和菜单缓存只在本标签页使用。
 * 其他子系统使用浏览器 Cookie 和本地缓存共享登录状态。
 */
export function setToken(data: DataInfo<Date>) {
  let expires = 0;
  const { accessToken, refreshToken } = data;
  const { isRemembered, loginDay } = useUserStoreHook();
  expires = new Date(data.expires).getTime(); // 如果后端直接设置时间戳，将此处代码改为expires = data.expires，然后把上面的DataInfo<Date>改成DataInfo<number>即可
  const cookieString = JSON.stringify({ accessToken, expires, refreshToken });

  if (tabAccountsEnabled()) {
    const account = readAccount();
    if (account && account.accessToken !== accessToken) {
      selectAccount({ ...account, accessToken, expires, refreshToken });
    }
  } else {
    expires > 0
      ? Cookies.set(TokenKey, cookieString, {
          expires: (expires - Date.now()) / 86400000
        })
      : Cookies.set(TokenKey, cookieString);

    Cookies.set(
      multipleTabsKey,
      "true",
      isRemembered
        ? {
            expires: loginDay
          }
        : {}
    );
  }

  function setUserKey({ avatar, username, nickname, roles, permissions }) {
    useUserStoreHook().SET_AVATAR(avatar);
    useUserStoreHook().SET_USERNAME(username);
    useUserStoreHook().SET_NICKNAME(nickname);
    useUserStoreHook().SET_ROLES(roles);
    useUserStoreHook().SET_PERMS(permissions);
    accountStorage().setItem(userKey, {
      refreshToken: tabAccountsEnabled() ? "" : refreshToken,
      expires,
      avatar,
      username,
      nickname,
      roles,
      permissions
    });
  }

  if (data.username && data.roles) {
    const { username, roles } = data;
    setUserKey({
      avatar: data?.avatar ?? "",
      username,
      nickname: data?.nickname ?? "",
      roles,
      permissions: data?.permissions ?? []
    });
  } else {
    const avatar =
      accountStorage().getItem<DataInfo<number>>(userKey)?.avatar ?? "";
    const username =
      accountStorage().getItem<DataInfo<number>>(userKey)?.username ?? "";
    const nickname =
      accountStorage().getItem<DataInfo<number>>(userKey)?.nickname ?? "";
    const roles =
      accountStorage().getItem<DataInfo<number>>(userKey)?.roles ?? [];
    const permissions =
      accountStorage().getItem<DataInfo<number>>(userKey)?.permissions ?? [];
    setUserKey({
      avatar,
      username,
      nickname,
      roles,
      permissions
    });
  }
}

/** 删除`token`以及key值为`user-info`的localStorage信息 */
export function removeToken() {
  if (tabAccountsEnabled()) {
    clearAccountPointer();
  } else {
    Cookies.remove(TokenKey);
    Cookies.remove(multipleTabsKey);
  }
  accountStorage().removeItem(userKey);
}

/** 格式化token（jwt格式） */
export const formatToken = (token: string): string => {
  return "Bearer " + token;
};

/** 是否有按钮级别的权限（根据登录接口返回的`permissions`字段进行判断）*/
export const hasPerms = (value: string | Array<string>): boolean => {
  if (!value) return false;
  const allPerms = "*:*:*";
  const { permissions } = useUserStoreHook();
  if (!permissions) return false;
  if (permissions.length === 1 && permissions[0] === allPerms) return true;
  const isAuths = isString(value)
    ? permissions.includes(value)
    : isIncludeAllChildren(value, permissions);
  return isAuths ? true : false;
};

import type { UserTenantOption } from "../api/user";

export type userType = {
  navigationVersion: number;
  logoutVersion: number;
  avatar?: string;
  username?: string;
  nickname?: string;
  roles?: Array<string>;
  permissions?: Array<string>;
  tenants?: Array<UserTenantOption>;
  currentTenantId?: string;
  isSuperAdmin?: boolean;
  isTenantAdmin?: boolean;
  isRemembered?: boolean;
  loginDay?: number;
};

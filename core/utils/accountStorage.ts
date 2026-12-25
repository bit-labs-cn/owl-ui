import { storageLocal, storageSession } from "@pureadmin/utils";
import { subsystemRegistry } from "@bit-labs.cn/owl-ui/subsystem/registry";

// 登录账号由每个管理端标签页独立选择。主题、语言等偏好仍由浏览器共享。
export function tabAccountsEnabled() {
  return !!subsystemRegistry.login()?.accountPicker;
}

export function accountStorage() {
  return tabAccountsEnabled() ? storageSession() : storageLocal();
}

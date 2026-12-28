import { storageLocal, storageSession } from "@pureadmin/utils";

let perTab = false;

/** 账号隔离由宿主在首次读取凭证前指定，与登录页和模块注册顺序无关。 */
export function configureAccountStorage(tabAccounts: boolean) {
  perTab = tabAccounts;
}

export function tabAccountsEnabled() {
  return perTab;
}

export function accountStorage() {
  return perTab ? storageSession() : storageLocal();
}

// 每个账号独立写入，避免两个标签页同时添加账号时相互覆盖。
const prefix = "owl:account:";
const pointer = "owl:current-account";

export interface AccountSummary {
  key: string;
  username: string;
  nickname: string;
  avatar: string;
}

export interface BrowserAccount extends AccountSummary {
  accessToken: string;
  refreshToken: string;
  expires: number;
}

export function currentAccountKey() {
  return sessionStorage.getItem(pointer) ?? "";
}

export function readAccount(key = currentAccountKey()): BrowserAccount | undefined {
  if (!key) return;
  const raw = localStorage.getItem(prefix + key);
  if (!raw) return;
  try {
    const account: BrowserAccount = JSON.parse(raw);
    if (account.key === key && account.username && account.accessToken &&
        Number.isFinite(account.expires) && account.expires > Date.now()) {
      return account;
    }
  } catch {
    // 单条损坏记录不影响其他账号。
  }
  localStorage.removeItem(prefix + key);
}

export function listAccounts(): AccountSummary[] {
  const list: AccountSummary[] = [];
  for (const name of Object.keys(localStorage)) {
    if (!name.startsWith(prefix)) continue;
    const account = readAccount(name.slice(prefix.length));
    if (!account) continue;
    const { key, username, nickname, avatar } = account;
    list.push({ key, username, nickname, avatar });
  }
  return list.sort((a, b) => a.username.localeCompare(b.username));
}

export function selectAccount(account: BrowserAccount) {
  const name = prefix + account.key;
  const raw = JSON.stringify(account);
  if (localStorage.getItem(name) !== raw) localStorage.setItem(name, raw);
  sessionStorage.setItem(pointer, account.key);
}

export function forgetAccount(key: string) {
  if (key) localStorage.removeItem(prefix + key);
  if (currentAccountKey() === key) clearAccountPointer();
}

export function clearAccountPointer() {
  sessionStorage.removeItem(pointer);
}

export function onAccountChange(callback: (key: string | null) => void) {
  function changed(event: StorageEvent) {
    if (event.storageArea !== localStorage) return;
    if (event.key === null) callback(null);
    else if (event.key.startsWith(prefix)) callback(event.key.slice(prefix.length));
  }
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}

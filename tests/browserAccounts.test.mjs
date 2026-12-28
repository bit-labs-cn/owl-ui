import assert from "node:assert/strict";
import { test } from "node:test";
import {
  currentAccountKey,
  forgetAccount,
  listAccounts,
  readAccount,
  selectAccount
} from "../core/storage/browserAccounts.ts";

class Storage {
  getItem(key) {
    return this[key] ?? null;
  }
  setItem(key, value) {
    this[key] = String(value);
  }
  removeItem(key) {
    delete this[key];
  }
}

function account(key) {
  return {
    key,
    username: key,
    nickname: key,
    avatar: "",
    accessToken: "test-" + key,
    refreshToken: "",
    expires: Date.now() + 60000
  };
}

test("账号独立保存，切换只改变当前标签页的选择", () => {
  globalThis.localStorage = new Storage();
  const first = new Storage();
  globalThis.sessionStorage = first;
  selectAccount(account("admin"));
  selectAccount(account("member"));
  const second = new Storage();
  globalThis.sessionStorage = second;
  assert.equal(currentAccountKey(), "");
  assert.equal(listAccounts().length, 2);
  assert.ok(listAccounts().every(item => !("accessToken" in item)));
  selectAccount(readAccount("admin"));
  assert.equal(readAccount().username, "admin");
  globalThis.sessionStorage = first;
  assert.equal(readAccount().username, "member");
  const before = JSON.stringify(localStorage);
  for (const key of ["admin", "member", "admin"]) {
    selectAccount(readAccount(key));
    assert.equal(currentAccountKey(), key);
    assert.equal(JSON.stringify(localStorage), before);
  }
  forgetAccount("member");
  assert.equal(readAccount().username, "admin");
  assert.equal(listAccounts().length, 1);
  forgetAccount("admin");
  assert.equal(currentAccountKey(), "");
  globalThis.sessionStorage = second;
  assert.equal(readAccount(), undefined);
  assert.deepEqual(listAccounts(), []);
});

test("再次登录覆盖同一账号，过期和损坏记录不影响其他账号", () => {
  globalThis.localStorage = new Storage();
  globalThis.sessionStorage = new Storage();
  selectAccount(account("admin"));
  selectAccount({ ...account("admin"), nickname: "新昵称" });
  selectAccount({ ...account("member"), expires: Date.now() - 1 });
  localStorage.setItem("owl:account:broken", "{");
  localStorage.setItem("theme", "dark");
  assert.deepEqual(
    listAccounts().map(a => a.nickname),
    ["新昵称"]
  );
  assert.equal(localStorage.getItem("theme"), "dark");
  assert.equal(readAccount("member"), undefined);
});

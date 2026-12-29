import assert from "node:assert/strict";
import test from "node:test";
import { copyLink } from "../layouts/workspace/shell/clipboard.ts";
import { matchPages, navigation, recentPages } from "../layouts/workspace/shell/navigation.ts";

const menus = [
  {
    path: "/system",
    meta: { title: "系统管理" },
    children: [
      {
        path: "logs",
        meta: { title: "日志管理" },
        children: [
          { path: "/system/login-log/index", meta: { title: "系统监控", icon: "login" } },
          { path: "/system/operation-log/index", meta: { title: "系统监控", icon: "operation" } },
          { path: "/other", meta: { showLink: false, title: "隐藏页" } }
        ]
      },
      {
        path: "team",
        meta: { title: "组织" },
        children: [
          { path: "user", meta: { title: "用户管理" } },
          { path: "/system/team/user", meta: { title: "重复入口" } }
        ]
      }
    ]
  }
];
const render = data =>
  navigation(
    data,
    name => name,
    path => () => path
  );
const areas = render(menus);
const pages = areas.flatMap(area => area.sections.flatMap(section => section.pages));

const link = "http://lift-care.bitlabs.test/workspace.html#/lift-care/safety/index?tab=all&page=2";

test("复制链接优先使用浏览器接口，完整保留路径和查询参数", async () => {
  const writes = [];
  const browser = { clipboard: { writeText: async value => writes.push(value) } };
  assert.equal(await copyLink(link, browser, () => false), true);
  assert.deepEqual(writes, [link]);
});

test("HTTP 页面没有剪贴板接口时，在点击事件内同步复制", async () => {
  const writes = [];
  const result = copyLink(link, {}, value => {
    writes.push(value);
    return true;
  });
  assert.deepEqual(writes, [link]);
  assert.equal(await result, true);
});

test("剪贴板拒绝写入时尝试选区复制，两种方法均失败时返回失败", async () => {
  const browser = { clipboard: { writeText: async () => { throw new Error("denied"); } } };
  assert.equal(await copyLink(link, browser, value => value === link), true);
  assert.equal(await copyLink(link, browser, () => false), false);
  assert.equal(await copyLink(link, {}, () => { throw new Error("unsupported"); }), false);
});

test("工作台按完整路径映射权限菜单，不修改原始路由", () => {
  assert.deepEqual(
    pages.map(p => p.path),
    ["/system/login-log/index", "/system/operation-log/index", "/system/team/user"]
  );
  assert.equal(pages[2].icon(), "/system/team/user");
  assert.equal(menus[0].children[1].children[0].path, "user");
  assert.equal(render([{ ...menus[0], meta: { showLink: false } }]).length, 0);
});

test("工作台按所属分组、名称和路径组合搜索，保留同名页面", () => {
  assert.equal(matchPages(pages, "日志 系统监控").length, 2);
  assert.equal(matchPages(pages, " 组织 USER ")[0].title, "用户管理");
  assert.equal(matchPages(pages, "隐藏页").length, 0);
  assert.equal(matchPages(pages, "").length, 3);
});

test("最近访问只包含仍有权限的页面，重复路径保留最近一次", () => {
  const log = [
    { path: "/expired", time: 50 },
    { path: pages[1].path, time: 40 },
    { path: pages[0].path, time: 30 },
    { path: pages[1].path, time: 20 }
  ];
  assert.deepEqual(
    recentPages(pages, log).map(row => row.time),
    [40, 30]
  );
  assert.deepEqual(recentPages([], log), []);
});

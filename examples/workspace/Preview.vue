<script setup lang="ts">
import { computed, h, ref, onUnmounted, watchEffect } from "vue";
import { useStorage, useMediaQuery } from "@vueuse/core";
import Preferences from "../../layouts/workspace/views/preferences/index.vue";
import type { Language, DisplayMode } from "../../layouts/workspace/state/display";
import Workspace from "../../layouts/workspace/shell/Workspace.vue";
import Icon from "../../layouts/workspace/shell/Icon.vue";
import { home, navigation } from "../../layouts/workspace/shell/navigation";
import avatar from "./avatar.svg?url";

const data = [
  [
    "系统管理",
    "grid",
    [
      [
        "用户权限",
        ["用户管理", "profile"],
        ["角色管理", "shield"],
        ["用户组管理", "users"],
        ["部门管理", "building"],
        ["岗位管理", "work"]
      ],
      [
        "基础配置",
        ["菜单管理", "list"],
        ["接口管理", "link"],
        ["字典管理", "book"],
        ["系统配置", "setting"]
      ],
      ["日志管理", ["登录日志", "history"], ["操作日志", "file"]]
    ]
  ],
  [
    "电梯维保",
    "tools",
    [
      ["标准与安全", ["维保标准", "book"], ["安全配置", "shield"]],
      [
        "台账与资料",
        ["使用单位", "building"],
        ["项目管理", "panel"],
        ["维保合同", "file"],
        ["电梯台账", "stack"]
      ],
      [
        "维保作业",
        ["维保情况", "calendar"],
        ["维保任务", "check"],
        ["限速器校验", "timer"],
        ["签名管理", "edit"]
      ]
    ]
  ],
  [
    "通知中心",
    "inbox",
    [
      [
        "消息通知",
        ["我的消息", "notify"],
        ["消息类型", "folder"],
        ["消息模板", "file"],
        ["公告管理", "book"],
        ["发送记录", "history"]
      ]
    ]
  ],
  [
    "流程中心",
    "stack",
    [
      [
        "工作流程",
        ["待我处理", "timer"],
        ["我的申请", "file"],
        ["流程设计", "edit"],
        ["审批记录", "history"]
      ]
    ]
  ]
] as const;
const areas = navigation(
  data.map(([title, icon, sections], i) => ({
    path: "/area" + i,
    meta: { title, icon },
    children: sections.map(([section, ...entries], j) => ({
      path: "section" + j,
      meta: { title: section },
      children: entries.map(([label, symbol], k) => ({
        path: "page" + k,
        meta: { title: label, icon: symbol }
      }))
    }))
  })),
  t => t,
  (_, name) => () => h(Icon, { name: String(name) })
);
const pages = areas.flatMap(area => area.sections.flatMap(group => group.pages));
const person = { name: "林知远", username: "zhiyuan", avatar, tenant: "云创科技", role: "管理员" };
const now = Date.now();
const initial = {
  pins: [0, 4, 16, 22, 27].map(i => pages[i].path),
  visits: [
    0, 22, 15, 6, 4, 8, 0, 1, 2, 3, 7, 6, 7, 10, 11, 22, 16, 0, 3, 8, 9, 16, 7, 3, 0, 28, 26, 27,
    29, 2, 3, 0, 4, 6, 9, 29, 1, 24, 16, 1, 14, 0, 2, 7, 22, 24, 21, 23, 0, 19
  ].map((index, i) => ({
    path: pages[index].path,
    time: now - 60000 * (3 + i * 13 + Math.floor(i / 9) * 1450)
  }))
};
const path = ref(location.hash.slice(1) || home);
const query = ref("");
const mode = useStorage<DisplayMode>("owl-workspace-preview:mode", "light");
const locale = useStorage<Language>("owl-workspace-preview:locale", "zh");
const system = useMediaQuery("(prefers-color-scheme: dark)");
const dark = computed(() => mode.value === "dark" || (mode.value === "system" && system.value));
watchEffect(() => document.documentElement.classList.toggle("dark", dark.value));
const title = computed(
  () =>
    pages.find(p => p.path === path.value)?.title ||
    (path.value === "/profile" ? "个人中心" : "系统设置")
);
function navigate() {
  path.value = location.hash.slice(1) || home;
  query.value = "";
}
window.addEventListener("hashchange", navigate);
onUnmounted(() => window.removeEventListener("hashchange", navigate));
function theme() {
  mode.value = dark.value ? "light" : "dark";
}
const group = computed(() => pages.find(p => p.path === path.value)?.group);
const rows = computed(() =>
  pages.filter(p => p.group === group.value && p.title.includes(query.value))
);
function open(value: string) {
  location.hash = value;
}
</script>

<template>
  <Workspace
    brand="Owl Admin"
    scope="owl-workspace-preview"
    :initial="initial"
    :viewer="person"
    :areas="areas"
    :path="path"
    :title="title"
    :dark="dark"
    :mode="mode"
    :locale="locale"
    :defaults="{ mode: 'light', locale: 'zh', sidebar: true, showLogo: true }"
    @mode="mode = $event"
    @language="locale = $event"
    @theme="theme"
    @open="open"
  >
    <Preferences v-if="path === '/preferences'" />
    <section v-else class="demo main-content">
      <button @click="open(home)">← 返回工作台</button>
      <h1>{{ title }}</h1>
      <div v-if="path === '/profile'" class="person">
        <img :src="avatar" alt="" />{{ person.name }} · {{ person.tenant }} · {{ person.role }}
      </div>
      <template v-else>
        <div class="demo-table">
          <div>
            <b>{{ group }} · 页面预览</b
            ><input v-model="query" type="search" placeholder="按页面名称筛选" />
          </div>
          <button v-for="row in rows" :key="row.path" @click="open(row.path)">
            <component :is="row.icon" :style="{ color: row.color }" />
            {{ row.title }} <span>{{ row.path === path ? "当前页面" : "打开 →" }}</span>
          </button>
          <p v-if="!rows.length">没有匹配的页面</p>
        </div>
      </template>
    </section>
  </Workspace>
</template>
<style scoped>
.demo button {
  color: inherit;
  background: none;
  cursor: pointer;
}
h1 {
  font-size: 24px;
  font-weight: 600;
  margin: 20px 0;
}
.person,
.demo-table {
  border: 1px solid var(--ws-line);
  border-radius: 10px;
}
.person,
.demo-table > div,
.demo-table button,
.demo-table p {
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  gap: 12px;
  align-items: center;
  padding: 18px;
}
.person img {
  width: 56px;
  border-radius: 50%;
}
.demo-table button {
  border-top: 1px solid var(--ws-line);
}
.demo-table button:hover {
  background: var(--ws-soft);
}
.demo-table input {
  border: 1px solid var(--ws-line);
  background: none;
  padding: 6px 10px;
  border-radius: 6px;
}
.demo-table span,
.demo-table input {
  margin-left: auto;
}
</style>

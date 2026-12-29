<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import { useEventListener, useMediaQuery, useStorage } from "@vueuse/core";
import Icon from "./Icon.vue";
import PageIcon from "./PageIcon.vue";
import Overview from "./Overview.vue";
import { provideDisplay, type DisplayConfig } from "../state/useDisplay";
import type { DisplayMode, Language } from "../state/display";
import { copyLink } from "./clipboard";
import {
  home,
  matchPages,
  recentPages,
  type Area,
  type Person,
  type Page,
  type Visit
} from "./navigation";
import "./workspace.scss";
import "./overview.scss";

const props = defineProps<{
  scope: string;
  brand: string;
  logo?: string;
  viewer: Person;
  path: string;
  title: string;
  areas: Area[];
  dark: boolean;
  mode: DisplayMode;
  locale: Language;
  defaults: DisplayConfig;
  initial?: { pins: string[]; visits: Visit[] };
}>();
const emit = defineEmits<{
  open: [path: string, page?: Page];
  theme: [];
  mode: [DisplayMode];
  language: [Language];
}>();
const mobile = useMediaQuery("(max-width: 860px)");
const narrow = useMediaQuery("(max-width: 1230px)");
const railOnly = useStorage(props.scope + ":rail", !props.defaults.sidebar);
const leftOpen = ref(false);
const rightOpen = ref(false);
const rightHidden = useStorage(props.scope + ":hideProfile", false);
const isHome = computed(() => props.path === home);
const showRight = computed(() =>
  narrow.value || !isHome.value ? rightOpen.value : !rightHidden.value
);
function togglePanel() {
  if (narrow.value || !isHome.value) rightOpen.value = !rightOpen.value;
  else rightHidden.value = !rightHidden.value;
  leftOpen.value = false;
}
function toggleNav() {
  if (mobile.value) leftOpen.value = !leftOpen.value;
  else railOnly.value = !railOnly.value;
  rightOpen.value = false;
}
function dismiss() {
  rightOpen.value = leftOpen.value = false;
}

const activeModule = ref("");
const areas = computed(() => props.areas);
const pages = computed(() => areas.value.flatMap(a => a.sections.flatMap(s => s.pages)));
const current = computed(() => pages.value.find(p => p.path === props.path));
const area = computed(() => areas.value.find(a => a.key === activeModule.value) ?? areas.value[0]);
const pins = useStorage<string[]>(props.scope + ":stars", props.initial?.pins ?? []);
const visits = useStorage<Visit[]>(
  props.scope + ":visits",
  props.initial?.visits ?? [],
  sessionStorage
);
const { options, en, text } = provideDisplay(props.scope, props.defaults, {
  mode: computed(() => props.mode),
  locale: computed(() => props.locale),
  setMode: value => emit("mode", value),
  setLocale: value => emit("language", value),
  railOnly,
  rightHidden,
  search,
  toggleNav,
  togglePanel,
  toggleTheme: () => emit("theme"),
  historyCount: computed(() => visits.value.length),
  clearHistory: () => {
    visits.value = [];
  },
  notify: toast
});
const selected = computed(() => new Set(pins.value));
const favorites = computed(() => pages.value.filter(page => selected.value.has(page.path)));
const recent = computed(() => recentPages(pages.value, visits.value));
const closed = ref(new Set<string>());
const tab = ref("summary");
const main = ref<HTMLElement>();
const finder = ref<HTMLDialogElement>();
const manualCopy = ref<HTMLDialogElement>();
const linkField = ref<HTMLInputElement>();
const field = ref<HTMLInputElement>();
const query = ref("");
const pinMode = ref(false);
const cursor = ref(0);
const matches = computed(() => matchPages(pages.value, query.value));
const now = ref(new Date());
const timer = setInterval(() => (now.value = new Date()), 30000);
const status = ref("");
let messageTimer: ReturnType<typeof setTimeout>;
onUnmounted(() => {
  clearInterval(timer);
  clearTimeout(messageTimer);
});

function toast(message: string) {
  status.value = message;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (status.value = ""), 2200);
}

function switchArea(key: string) {
  activeModule.value = key;
  if (mobile.value) leftOpen.value = true;
  else railOnly.value = false;
  rightOpen.value = false;
}
function fold(key: string) {
  if (closed.value.has(key)) closed.value.delete(key);
  else closed.value.add(key);
}
function pin(path: string) {
  const saved = selected.value.has(path);
  pins.value = saved ? pins.value.filter(p => p !== path) : [path, ...pins.value];
  if (!finder.value?.open)
    toast(
      saved
        ? text("已移出收藏", "Removed from favorites")
        : text("已加入收藏", "Added to favorites")
    );
}
function go(path: string) {
  dismiss();
  finder.value?.close();
  emit(
    "open",
    path,
    pages.value.find(p => p.path === path)
  );
}
function showTab(value: string) {
  tab.value = value;
  go(home);
}
watch(
  () => current.value?.path,
  path => {
    if (!path) return;
    activeModule.value = current.value!.module;
    const parent = area.value?.sections.find(s => s.pages.some(p => p.path === path));
    if (parent) closed.value.delete(parent.key);
    if (options.value.recordVisits)
      visits.value = [{ path, time: Date.now() }, ...visits.value].slice(0, 120);
  },
  { immediate: true }
);
watch([() => props.path, narrow, mobile], dismiss);
watch([() => props.path, tab], () => main.value?.scrollTo(0, 0));

async function search(star = false) {
  dismiss();
  pinMode.value = star;
  query.value = "";
  cursor.value = 0;
  finder.value?.showModal();
  await nextTick();
  field.value?.focus();
  field.value?.closest("dialog")?.querySelector(".ws-results")?.scrollTo(0, 0);
}
function choose(item?: Page) {
  if (!item) return;
  if (pinMode.value) pin(item.path);
  else go(item.path);
}
function step(amount: number) {
  const n = matches.value.length;
  if (!n) return;
  cursor.value = (cursor.value + amount + n) % n;
  finder.value?.querySelectorAll(".ws-result")[cursor.value]?.scrollIntoView({ block: "nearest" });
}
useEventListener(window, "keydown", event => {
  if (event.isComposing || finder.value?.open || manualCopy.value?.open || event.defaultPrevented)
    return;
  if (event.key === "Escape") dismiss();
  if (event.ctrlKey || event.metaKey || event.altKey) {
    const key = event.key.toLowerCase();
    const overlays = document.querySelectorAll(
      ".el-overlay :is(.el-dialog, .el-drawer, .el-message-box)"
    );
    if (Array.from(overlays).some(panel => panel.getClientRects().length)) return;
    if (document.querySelector("dialog[open]")) return;
    if (event.altKey) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
      if (key === "t" || key === "p") {
        event.preventDefault();
        if (key === "t") emit("theme");
        else togglePanel();
      }
      return;
    }
    if (key === "k") {
      event.preventDefault();
      search();
    } else if (key === "b") {
      event.preventDefault();
      toggleNav();
    }
  }
});
const workspaceLinks = computed(() => [
  { key: "summary", title: text("我的工作台", "My workspace"), icon: "home" },
  {
    key: "stars",
    title: text("我的收藏", "Favorites"),
    icon: "star",
    count: favorites.value.length
  },
  { key: "recent", title: text("最近访问", "Recent"), icon: "history", count: recent.value.length }
]);
const shortcuts = computed(() => {
  const byPath = new Map(pages.value.map(page => [page.path, page]));
  const result: Page[] = [];
  for (const path of pins.value) {
    const entry = byPath.get(path);
    if (entry) result.push(entry);
    byPath.delete(path);
  }
  return [...result, ...byPath.values()].slice(0, 4);
});

async function copyPage() {
  const url = location.href;
  if (await copyLink(url)) return toast(text("已复制页面链接", "Page link copied"));
  if (!manualCopy.value || !linkField.value || location.href !== url) return;
  linkField.value.value = url;
  manualCopy.value.showModal();
  linkField.value.select();
}
</script>

<template>
  <div class="ws-host">
    <slot name="banner" />
    <div
      class="ws-frame"
      :class="{ 'ws-nav-closed': !mobile && railOnly, 'ws-nav-open': leftOpen }"
    >
      <aside class="ws-rail" :aria-label="text('模块切换', 'Switch module')">
        <button
          v-if="options.showLogo"
          class="ws-mark"
          :title="brand"
          :aria-label="brand"
          @click="showTab('summary')"
        >
          <img v-if="logo" :src="logo" alt="" />
          <Icon v-else name="grid" />
        </button>
        <div class="ws-areas">
          <button
            v-for="item in areas"
            :key="item.key"
            :class="{ chosen: area?.key === item.key }"
            :title="item.title"
            :aria-label="item.title"
            @click="switchArea(item.key)"
          >
            <component :is="item.icon" v-if="item.icon" />
            <Icon v-else name="folder" />
          </button>
        </div>
        <button
          :title="text('搜索菜单', 'Search menu')"
          :aria-label="text('搜索菜单', 'Search menu')"
          @click="search()"
        >
          <Icon name="search" />
        </button>
        <button
          :aria-label="dark ? text('浅色模式', 'Light mode') : text('深色模式', 'Dark mode')"
          :title="dark ? text('浅色模式', 'Light mode') : text('深色模式', 'Dark mode')"
          @click="emit('theme')"
        >
          <Icon :name="dark ? 'sun' : 'moon'" />
        </button>
        <button
          :aria-label="en ? 'Settings' : '系统设置'"
          :title="en ? 'Settings' : '系统设置'"
          :class="{ chosen: path === '/preferences' }"
          @click="go('/preferences')"
        >
          <Icon name="setting" />
        </button>
        <slot name="account" :avatar="viewer.avatar">
          <button class="ws-account" :title="viewer.name" @click="go('/profile')">
            <img v-if="viewer.avatar" :src="viewer.avatar" alt="" />
            <span v-else>{{ viewer.name.slice(0, 1) }}</span>
          </button>
        </slot>
      </aside>

      <section class="ws-surface">
        <header class="ws-top">
          <div class="ws-trail">
            <button
              class="ws-icon-btn"
              :title="text('切换导航 (Ctrl B)', 'Toggle navigation (Ctrl B)')"
              :aria-label="text('切换导航', 'Toggle navigation')"
              @click="toggleNav"
            >
              <Icon :name="mobile ? 'menu' : 'left'" />
            </button>
            <span>{{ brand }}</span
            ><i>/</i
            ><strong>{{
              isHome
                ? en
                  ? "Workspace"
                  : "工作台"
                : path === "/preferences" && en
                  ? "Settings"
                  : title
            }}</strong>
          </div>
          <button
            class="ws-search"
            :aria-label="text('搜索菜单和页面', 'Search menus and pages')"
            @click="search()"
          >
            <Icon name="search" /><span>{{ text("搜索菜单和页面", "Search menus and pages") }}</span
            ><kbd>Ctrl K</kbd>
          </button>
          <div class="ws-tools">
            <slot name="actions" />
            <button
              v-if="current"
              class="ws-plain"
              :aria-pressed="selected.has(path)"
              :aria-label="text('收藏当前页面', 'Star page')"
              @click="pin(path)"
            >
              <Icon :name="selected.has(path) ? 'pinned' : 'star'" /><span>{{
                selected.has(path) ? text("已收藏", "Starred") : text("收藏", "Star")
              }}</span>
            </button>
            <button
              class="ws-plain ws-copy"
              :title="text('复制链接', 'Copy link')"
              :aria-label="text('复制链接', 'Copy link')"
              @click="copyPage"
            >
              <Icon name="link" /><span>{{ text("复制链接", "Copy link") }}</span>
            </button>
            <button
              :aria-pressed="showRight"
              class="ws-plain"
              :class="{ solid: showRight }"
              :aria-label="text('个人面板', 'Profile panel')"
              :title="text('个人面板', 'Profile panel')"
              @click="togglePanel"
            >
              <Icon name="right" /><span>{{ text("个人面板", "Profile panel") }}</span>
            </button>
          </div>
        </header>

        <div class="ws-body">
          <button
            v-if="leftOpen || rightOpen"
            class="ws-scrim"
            :aria-label="text('收起面板', 'Close panel')"
            @click="dismiss"
          />
          <nav class="ws-nav" :aria-label="text('页面导航', 'Page navigation')">
            <div class="ws-section-title">
              <b>{{ area?.title || text("工作空间", "Workspace") }}</b>
              <button
                class="ws-icon-btn"
                :aria-label="text('查找页面', 'Find page')"
                :title="text('查找页面', 'Find page')"
                @click="search()"
              >
                <Icon name="filter" />
              </button>
              <button
                class="ws-icon-btn"
                :aria-label="text('收起导航', 'Collapse')"
                :title="text('收起导航', 'Collapse')"
                @click="toggleNav"
              >
                <Icon name="left" />
              </button>
            </div>
            <button class="ws-plain ws-add" @click="search(true)">
              <Icon name="add" />{{ text("添加常用页面", "Add favorites") }}
            </button>
            <button
              v-for="entry in workspaceLinks"
              :key="entry.key"
              class="ws-nav-row"
              :class="{ current: isHome && tab === entry.key }"
              @click="showTab(entry.key)"
            >
              <Icon :name="entry.icon" /><span>{{ entry.title }}</span>
              <small v-if="entry.count">{{ entry.count }}</small>
            </button>
            <section v-for="group in area?.sections" :key="group.key" class="ws-nav-group">
              <button
                class="ws-group-btn"
                :aria-expanded="!closed.has(group.key)"
                @click="fold(group.key)"
              >
                {{ group.title || area?.title }}<Icon name="down" />
              </button>
              <div v-show="!closed.has(group.key)" class="ws-branch">
                <button
                  v-for="page in group.pages"
                  :key="page.path"
                  class="ws-nav-row"
                  :title="page.title"
                  :aria-current="page.path === path ? 'page' : undefined"
                  :class="{ current: page.path === path }"
                  @click="go(page.path)"
                >
                  <PageIcon :page="page" /><span>{{ page.title }}</span>
                  <Icon v-if="selected.has(page.path)" name="pinned" />
                </button>
              </div>
            </section>
            <div class="ws-nav-footer">
              <slot name="footer" />
              <button class="ws-nav-row" @click="showTab('all')">
                <Icon name="grid" />{{ text("全部页面", "All pages")
                }}<small>{{ pages.length }}</small>
              </button>
              <div v-if="pages.length" class="ws-progress">
                <div>
                  <span>{{ text("已访问", "Visited") }}</span
                  ><b>{{ recent.length }} / {{ pages.length }}</b>
                </div>
                <div class="ws-meter">
                  <i :style="{ width: (recent.length / pages.length) * 100 + '%' }" />
                </div>
              </div>
            </div>
          </nav>

          <main ref="main" class="ws-main" :class="{ 'ws-page': !isHome }">
            <Overview
              v-if="isHome"
              v-model:tab="tab"
              :pages="pages"
              :areas="areas"
              :visits="visits"
              :recent="recent"
              :favorites="favorites"
              :now="now"
              @pin="pin"
              @open="go"
              @find="search(true)"
            />
            <slot v-else />
          </main>

          <aside
            v-if="showRight"
            class="ws-person"
            :class="{ floating: narrow || !isHome }"
            :aria-label="text('个人面板', 'Profile panel')"
          >
            <div class="ws-cover">
              <button
                class="ws-icon-btn"
                :title="text('编辑个人资料', 'Edit profile')"
                :aria-label="text('编辑个人资料', 'Edit profile')"
                @click="go('/profile')"
              >
                <Icon name="edit" />
              </button>
            </div>
            <div class="ws-person-body">
              <button
                class="ws-portrait"
                :aria-label="text('个人中心', 'Profile')"
                @click="go('/profile')"
              >
                <img v-if="viewer.avatar" :src="viewer.avatar" alt="" />
                <span v-else>{{ viewer.name.slice(0, 1) }}</span>
              </button>
              <h2>{{ viewer.name }}</h2>
              <div class="ws-id">
                <span v-if="viewer.username">@{{ viewer.username }}</span
                ><small v-if="viewer.name !== viewer.role">{{ viewer.role }}</small>
              </div>
              <div class="ws-person-actions">
                <button class="ws-plain" @click="go('/profile')">
                  <Icon name="profile" />{{ text("资料", "Profile") }}
                </button>
                <button class="ws-plain" @click="go('/preferences')">
                  <Icon name="setting" />{{ text("设置", "Settings") }}
                </button>
                <button class="ws-plain" @click="emit('theme')">
                  <Icon :name="dark ? 'sun' : 'moon'" />{{ text("外观", "Theme") }}
                </button>
              </div>
              <div class="ws-facts">
                <div>
                  <small>{{ text("当前空间", "Workspace") }}</small
                  ><b :title="viewer.tenant">{{ viewer.tenant }}</b>
                </div>
                <div>
                  <small>{{ text("本地时间", "Local time") }}</small
                  ><b>{{
                    now.toLocaleTimeString(en ? "en-US" : "zh-CN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: options.hour12
                    })
                  }}</b>
                </div>
              </div>
              <div class="ws-section-title">
                <b>{{ text("快捷访问", "Quick access") }}</b
                ><button
                  class="ws-icon-btn"
                  :aria-label="text('设置快捷访问', 'Edit quick access')"
                  @click="search(true)"
                >
                  <Icon name="add" />
                </button>
              </div>
              <button
                v-for="item in shortcuts"
                :key="item.path"
                class="ws-shortcut"
                @click="go(item.path)"
              >
                <PageIcon :page="item" />
                <span
                  ><b>{{ item.title }}</b
                  ><small>{{ item.group }}</small></span
                >
                <Icon name="next" />
              </button>
              <div class="ws-tip">
                <Icon name="spark" /><b>{{ text("快速打开页面", "Quick launch") }}</b>
                <button class="ws-plain solid" @click="search()">
                  {{ text("搜索菜单", "Search menu") }} <kbd>Ctrl K</kbd>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>

    <Teleport to="body">
      <dialog
        ref="manualCopy"
        class="ws-finder"
        :aria-label="text('手动复制链接', 'Copy manually')"
        @cancel.prevent
      >
        <div class="ws-search-field">
          <Icon name="link" />
          <input
            ref="linkField"
            readonly
            :aria-label="text('页面链接', 'Page link')"
            @click="linkField?.select()"
          />
          <button
            class="ws-icon-btn"
            :aria-label="text('关闭', 'Close')"
            @click="manualCopy?.close()"
          >
            <Icon name="close" />
          </button>
        </div>
        <p class="ws-copy-hint">
          {{
            text(
              "浏览器未能自动复制。请按 Ctrl+C 或 ⌘C 复制选中的链接。",
              "Press Ctrl+C or ⌘C to copy the selected link."
            )
          }}
        </p>
      </dialog>
      <dialog
        ref="finder"
        class="ws-finder"
        :aria-label="
          pinMode ? text('管理收藏', 'Manage favorites') : text('搜索菜单', 'Search menu')
        "
        @cancel.prevent
      >
        <div>
          <div class="ws-search-field">
            <Icon :name="pinMode ? 'star' : 'search'" />
            <input
              ref="field"
              v-model="query"
              :aria-label="
                pinMode
                  ? text('管理收藏', 'Manage favorites')
                  : text('搜索菜单和页面', 'Search menus and pages')
              "
              :placeholder="
                pinMode
                  ? text('选择要收藏的页面', 'Select pages to star')
                  : text('搜索菜单和页面', 'Search menus and pages')
              "
              @input="cursor = 0"
              @keydown.down.prevent="step(1)"
              @keydown.up.prevent="step(-1)"
              @keydown.enter.prevent="!$event.isComposing && choose(matches[cursor])"
            />
            <button
              class="ws-icon-btn"
              :aria-label="text('关闭', 'Close')"
              @click="finder?.close()"
            >
              <Icon name="close" />
            </button>
          </div>
          <div class="ws-results">
            <button
              v-for="(page, i) in matches"
              :key="page.path"
              class="ws-result"
              :class="{ chosen: i === cursor }"
              @mousemove="cursor = i"
              @click="choose(page)"
            >
              <PageIcon :page="page" />{{ page.title }}<small>{{ page.group }}</small>
              <Icon :name="pinMode ? (selected.has(page.path) ? 'pinned' : 'star') : 'arrow'" />
            </button>
            <p v-if="!matches.length" class="ws-empty">
              {{ text("没有匹配的页面", "No matching pages") }}
            </p>
          </div>
        </div>
      </dialog>
    </Teleport>
    <div v-if="status" class="ws-status" role="status">{{ status }}</div>
  </div>
</template>

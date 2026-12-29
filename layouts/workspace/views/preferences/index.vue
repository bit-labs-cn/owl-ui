<script setup lang="ts">
import { computed, ref } from "vue";
import { useFullscreen } from "@vueuse/core";
import Icon from "../../shell/Icon.vue";
import { accents, neutralAccent, swatchInk } from "../../state/display";
import { useDisplay } from "../../state/useDisplay";
import "./settings.scss";

const {
  options,
  mode,
  setMode,
  locale,
  setLocale,
  railOnly,
  rightHidden,
  search,
  toggleNav,
  togglePanel,
  toggleTheme,
  clearHistory,
  historyCount,
  reset,
  notify,
  text: label
} = useDisplay();
const { isFullscreen, isSupported, toggle } = useFullscreen();
const query = ref("");
const confirm = ref<HTMLDialogElement>();
const action = ref<"reset" | "clear">("reset");
const modes = [
  { key: "light", icon: "sun", zh: "浅色", en: "Light" },
  { key: "dark", icon: "moon", zh: "深色", en: "Dark" },
  { key: "system", icon: "screen", zh: "跟随系统", en: "System" }
] as const;
const densities = [
  { key: "small", zh: "紧凑", en: "Compact" },
  { key: "default", zh: "标准", en: "Standard" },
  { key: "large", zh: "宽松", en: "Roomy" }
] as const;
const widths = [0, 1280, 1440, 1600];
const preset = computed(() => accents.find(c => c.color === options.value.accent));
const custom = computed(() => !preset.value);
const groups = {
  appearance:
    "外观与主题 整体风格 主题强调色 调色板 自定义 浅色 深色 跟随系统 appearance theme color accent custom light dark system " +
    accents.map(c => c.zh + " " + c.en).join(" "),
  layout:
    "布局与显示 页面内容宽度 自适应 表格默认密度 紧凑 标准 宽松 左侧导航 展开 折叠 工作台个人面板 右栏 侧栏标志 Logo layout display sidebar profile panel table density page width compact standard roomy",
  language:
    "语言与区域 界面语言 简体中文 英文 English 时间格式 12小时 24小时 language region time clock",
  access: "无障碍 高对比度 减少动效 动画 辅助 accessibility contrast motion",
  tools:
    "快捷工具 键盘快捷键 全屏 搜索菜单 切换导航 明暗 切换个人面板 shortcuts tools fullscreen search keyboard toggle navigation panel theme",
  history: "访问记录 最近访问 清空访问记录 记录页面访问 隐私 activity history privacy clear recent"
};
const visible = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/);
  return Object.fromEntries(
    Object.entries(groups).map(([key, text]) => [
      key,
      terms.every(term => text.toLowerCase().includes(term))
    ])
  );
});
const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
const tools = computed(() => [
  {
    icon: "search",
    label: label("搜索菜单", "Search menus"),
    keys: [mod, "K"],
    run: () => search()
  },
  { icon: "left", label: label("切换导航", "Toggle navigation"), keys: [mod, "B"], run: toggleNav },
  {
    icon: "right",
    label: label("切换个人面板", "Toggle profile panel"),
    keys: ["Alt", "P"],
    run: togglePanel
  },
  { icon: "moon", label: label("切换明暗", "Toggle theme"), keys: ["Alt", "T"], run: toggleTheme },
  ...(isSupported.value
    ? [
        {
          icon: "fullscreen",
          label: isFullscreen.value
            ? label("退出全屏", "Exit full screen")
            : label("进入全屏", "Full screen"),
          keys: [],
          run: async () => {
            try {
              await toggle();
            } catch {
              notify(label("浏览器未允许全屏", "Full screen unavailable"));
            }
          }
        }
      ]
    : [])
]);
const confirmTitle = computed(() =>
  action.value === "reset"
    ? label("恢复默认设置", "Restore defaults")
    : label("清空访问记录", "Clear visit history")
);
function ask(next: "reset" | "clear") {
  action.value = next;
  confirm.value?.showModal();
}
function apply() {
  confirm.value?.close();
  if (action.value === "reset") {
    reset();
    query.value = "";
    notify(label("已恢复默认设置", "Defaults restored"));
  } else {
    clearHistory();
    notify(label("已清空访问记录", "Visit history cleared"));
  }
}
</script>

<template>
  <section class="ws-settings">
    <header class="pref-header">
      <h1>{{ label("系统设置", "Settings") }}</h1>
      <label class="pref-search">
        <Icon name="search" />
        <input
          v-model="query"
          type="search"
          :placeholder="label('搜索设置', 'Search settings')"
          :aria-label="label('搜索设置', 'Search settings')"
        />
      </label>
      <button class="pref-btn" @click="ask('reset')">
        <Icon name="reset" />{{ label("恢复默认", "Reset") }}
      </button>
    </header>
    <section v-if="!Object.values(visible).some(Boolean)" class="pref-empty">
      <Icon name="search" />{{ label("没有找到相关设置", "No settings found") }}
      <button class="pref-btn" @click="query = ''">{{ label("清除搜索", "Clear search") }}</button>
    </section>
    <div v-else class="pref-columns">
      <div v-if="visible.appearance || visible.layout" class="pref-stack">
        <section v-if="visible.appearance" class="pref-box">
          <h2><Icon name="palette" />{{ label("外观与主题", "Appearance") }}</h2>
          <div class="pref-modes" role="group" :aria-label="label('整体风格', 'Theme mode')">
            <button
              v-for="item in modes"
              :key="item.key"
              :aria-pressed="mode === item.key"
              class="pref-mode"
              @click="setMode(item.key)"
            >
              <span :class="['pref-thumb', item.key]" aria-hidden="true">
                <span class="pref-window">
                  <span class="mini-rail"><i /><i /><i /></span>
                  <span class="mini-menu"><i /><i /><i /></span>
                  <span class="mini-board"><i /><i /><i /><i /></span>
                </span>
                <Icon v-if="mode === item.key" name="check" />
              </span>
              <span><Icon :name="item.icon" />{{ item[locale] }}</span>
            </button>
          </div>
          <div class="pref-accent">
            <div>
              <b>{{ label("主题色", "Accent color") }}</b
              ><code
                >{{ preset?.[locale] ?? label("自定义", "Custom") }} ·
                {{ options.accent.toUpperCase() }}</code
              >
            </div>
            <div class="pref-swatches" role="group" :aria-label="label('主题色', 'Accent color')">
              <button
                v-for="c in accents"
                :key="c.color"
                :class="{ 'pref-neutral': c === neutralAccent }"
                :style="{ '--swatch': c.color, color: swatchInk(c.color) }"
                :aria-label="c[locale]"
                :title="c[locale]"
                :aria-pressed="options.accent === c.color"
                @click="options.accent = c.color"
              >
                <Icon v-if="options.accent === c.color" name="tick" />
              </button>
              <label
                class="pref-custom"
                :class="{ custom }"
                :style="{
                  '--swatch': options.accent,
                  color: custom ? swatchInk(options.accent) : undefined
                }"
                :title="label('自定义颜色', 'Custom color')"
              >
                <Icon :name="custom ? 'tick' : 'add'" />
                <input
                  type="color"
                  v-model="options.accent"
                  :aria-label="label('自定义颜色', 'Custom color')"
                />
              </label>
            </div>
          </div>
        </section>

        <section v-if="visible.layout" class="pref-box">
          <h2><Icon name="panel" />{{ label("布局与显示", "Layout & display") }}</h2>
          <div class="pref-row">
            <b>{{ label("内容宽度", "Content width") }}</b>
            <div class="pref-choices">
              <button
                v-for="w in widths"
                :key="w"
                :aria-pressed="options.width === w"
                @click="options.width = w"
              >
                {{ w || label("自适应", "Auto") }}
              </button>
            </div>
          </div>
          <div class="pref-row">
            <b>{{ label("表格默认密度", "Table density") }}</b>
            <div class="pref-choices">
              <button
                v-for="d in densities"
                :key="d.key"
                :aria-pressed="options.density === d.key"
                @click="options.density = d.key"
              >
                <i :class="['pref-density', d.key]" aria-hidden="true" />{{ d[locale] }}
              </button>
            </div>
          </div>
          <label class="pref-row">
            <b>{{ label("展开桌面导航", "Expand desktop navigation") }}</b>
            <input
              class="pref-switch"
              type="checkbox"
              role="switch"
              :checked="!railOnly"
              @change="railOnly = !railOnly"
            />
          </label>
          <label class="pref-row">
            <b>{{ label("工作台显示个人面板", "Show dashboard profile") }}</b>
            <input
              class="pref-switch"
              type="checkbox"
              role="switch"
              :checked="!rightHidden"
              @change="rightHidden = !rightHidden"
            />
          </label>
          <label class="pref-row">
            <b>{{ label("显示站点标志", "Show site logo") }}</b>
            <input class="pref-switch" type="checkbox" role="switch" v-model="options.showLogo" />
          </label>
        </section>
      </div>

      <div
        v-if="visible.language || visible.access || visible.tools || visible.history"
        class="pref-stack"
      >
        <section v-if="visible.language" class="pref-box">
          <h2><Icon name="globe" />{{ label("语言与区域", "Language & region") }}</h2>
          <div class="pref-row">
            <b>{{ label("界面语言", "Language") }}</b>
            <div class="pref-choices">
              <button :aria-pressed="locale === 'zh'" @click="setLocale('zh')">简体中文</button>
              <button :aria-pressed="locale === 'en'" @click="setLocale('en')">English</button>
            </div>
          </div>
          <div class="pref-row">
            <b>{{ label("时间格式", "Time format") }}</b>
            <div class="pref-choices">
              <button :aria-pressed="!options.hour12" @click="options.hour12 = false">
                {{ label("24 小时", "24-hour") }}
              </button>
              <button :aria-pressed="options.hour12" @click="options.hour12 = true">
                {{ label("12 小时", "12-hour") }}
              </button>
            </div>
          </div>
        </section>

        <section v-if="visible.access" class="pref-box">
          <h2><Icon name="eye" />{{ label("无障碍", "Accessibility") }}</h2>
          <label class="pref-row">
            <b>{{ label("高对比度", "Increase contrast") }}</b>
            <input class="pref-switch" type="checkbox" role="switch" v-model="options.contrast" />
          </label>
          <label class="pref-row">
            <b>{{ label("减少动效", "Reduce motion") }}</b>
            <input
              class="pref-switch"
              type="checkbox"
              role="switch"
              v-model="options.reduceMotion"
            />
          </label>
        </section>

        <section v-if="visible.tools" class="pref-box">
          <h2><Icon name="bolt" />{{ label("快捷工具", "Quick actions") }}</h2>
          <button v-for="tool in tools" :key="tool.icon" class="pref-tool" @click="tool.run()">
            <Icon :name="tool.icon" />{{ tool.label }}
            <span
              ><kbd v-for="k in tool.keys" :key="k">{{ k }}</kbd
              ><Icon v-if="!tool.keys.length" name="up"
            /></span>
          </button>
        </section>

        <section v-if="visible.history" class="pref-box">
          <h2><Icon name="history" />{{ label("访问记录", "Visit history") }}</h2>
          <label class="pref-row">
            <b>{{ label("记录最近访问", "Remember recent pages") }}</b>
            <input
              class="pref-switch"
              type="checkbox"
              role="switch"
              v-model="options.recordVisits"
            />
          </label>
          <div class="pref-row">
            <b>{{ label("当前标签页", "This browser tab") }} · {{ historyCount }}</b>
            <button class="pref-btn" :disabled="!historyCount" @click="ask('clear')">
              {{ label("清空记录", "Clear history") }}
            </button>
          </div>
        </section>
      </div>
    </div>
    <Teleport to="body">
      <dialog
        class="ws-finder pref-confirm"
        ref="confirm"
        aria-labelledby="ws-confirm-title"
        @cancel.prevent
      >
        <h2 id="ws-confirm-title">{{ confirmTitle }}</h2>
        <p>
          {{
            action === "reset"
              ? label(
                  "将还原外观、语言与工作台偏好，保留收藏和访问记录。",
                  "Appearance, language and workspace settings will reset. Favorites and history will be kept."
                )
              : label(
                  "将删除当前标签页的访问记录，收藏不受影响。",
                  "Clear this tab’s visit history and keep favorites?"
                )
          }}
        </p>
        <footer>
          <button class="ws-plain" @click="confirm?.close()">{{ label("取消", "Cancel") }}</button>
          <button class="ws-plain solid" @click="apply">{{ label("确认", "Confirm") }}</button>
        </footer>
      </dialog>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeMount, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useFullscreen } from "@vueuse/core";
import { isNumber, useGlobal } from "@pureadmin/utils";
import { ElColorPickerPanel, ElMessage } from "element-plus";
import { emitter } from "../../state/events";
import { useColorMode } from "../../state/colorMode";
import { useAppStoreHook } from "../../state/app";
import { defaultControls } from "../../state/preferences";
import { layoutPreferences } from "../../state/layoutPreferences";
import {
  colorPalette,
  industryPalettes,
  isIndustry,
  normalizeHex,
  type Industry,
  type ThemeChoice
} from "../../state/industry";
import { useIndustryPreference } from "../../state/industryPreference";
import { useMultiTagsStoreHook } from "../../../../ui/navigation/tabs";
import { useTranslationLang } from "../../shell/hooks/useTranslationLang";
import { useResetPreferences } from "../../shell/hooks/useResetPreferences";
import PalettePreview from "../../shell/components/lay-setting/PalettePreview.vue";

import ArrowLeft from "@iconify-icons/ri/arrow-left-line";
import Palette from "@iconify-icons/ri/palette-line";
import Layout from "@iconify-icons/ri/layout-4-line";
import Globe from "@iconify-icons/ri/global-line";
import Tools from "@iconify-icons/ri/tools-line";
import Keyboard from "@iconify-icons/ri/keyboard-box-line";
import Search from "@iconify-icons/ri/search-line";
import Refresh from "@iconify-icons/ri/refresh-line";
import Fullscreen from "@iconify-icons/ri/fullscreen-line";
import FullscreenExit from "@iconify-icons/ri/fullscreen-exit-line";
import Sidebar from "@iconify-icons/ri/layout-left-line";
import Contrast from "@iconify-icons/ri/contrast-2-line";
import Restart from "@iconify-icons/ri/restart-line";
import Check from "@iconify-icons/ri/check-line";
import TabIcon from "@iconify-icons/ri/window-line";
import FooterIcon from "@iconify-icons/ri/layout-bottom-line";
import ImageIcon from "@iconify-icons/ri/image-line";
import HistoryIcon from "@iconify-icons/ri/history-line";
import EyeIcon from "@iconify-icons/ri/eye-line";
import FilterIcon from "@iconify-icons/ri/contrast-drop-2-line";
import LogoutIcon from "@iconify-icons/ri/logout-box-r-line";
import UndoIcon from "@iconify-icons/ri/arrow-go-back-line";
import CloseIcon from "@iconify-icons/ri/close-line";

defineOptions({ name: "UserPreferences" });

type SectionKey = "appearance" | "display" | "locale" | "tools" | "shortcuts";

const router = useRouter();
const { t } = useI18n();
const { mode, isDark, setMode, toggleTheme } = useColorMode();
const { locale, translationCh, translationEn } = useTranslationLang();
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
const { $storage, $config } = useGlobal<GlobalPropertiesApi>();
const appStore = useAppStoreHook();
const resetAndLogout = useResetPreferences();
const industry = useIndustryPreference();

const activeSection = ref<SectionKey>("appearance");
const query = ref("");

const markValue = ref<string>($storage.configure?.showModel ?? "smart");
const logoVal = ref<boolean>($storage.configure?.showLogo ?? true);
const settings = reactive({
  greyVal: Boolean($storage.configure?.grey),
  weakVal: Boolean($storage.configure?.weak),
  tabsVal: Boolean($storage.configure?.hideTabs),
  hideFooter: Boolean($storage.configure?.hideFooter),
  multiTagsCache: Boolean($storage.configure?.multiTagsCache),
  stretch: ($storage.configure?.stretch ?? false) as number | boolean
});

/* 自定义主题色编辑器状态 */
const hoveredIndustry = ref<Industry>();
const editingColor = ref(false);
const colorDraft = ref("");
const pickerColor = ref(industry.palette.value.accent);
const colorInputRef = ref<HTMLInputElement>();
const customBtnRef = ref<HTMLButtonElement>();

const customHex = computed(() => normalizeHex(colorDraft.value));
const colorInvalid = computed(() => editingColor.value && !customHex.value);
const previewPalette = computed(() => {
  if (editingColor.value && customHex.value) {
    return colorPalette(customHex.value);
  }
  if (hoveredIndustry.value && hoveredIndustry.value !== industry.current.value) {
    return industryPalettes[hoveredIndustry.value];
  }
  return industry.palette.value;
});

function industryLabel(key: Industry) {
  return locale.value.startsWith("zh")
    ? industryPalettes[key].name
    : t("panel.colors." + key);
}

const activeColorName = computed(() => {
  const choice = hoveredIndustry.value ?? industry.current.value;
  return editingColor.value || !isIndustry(choice)
    ? t("panel.custom")
    : industryLabel(choice);
});

const colorStatusText = computed(() => {
  if (editingColor.value || previewPalette.value !== industry.palette.value) {
    return t("panel.preview");
  }
  if (!industry.override.value) return t("panel.projectDefault");
  return t("panel.applied");
});

function selectColor(choice?: ThemeChoice) {
  hoveredIndustry.value = undefined;
  industry.select(choice);
  closeColorEditor();
}

function openColorEditor() {
  hoveredIndustry.value = undefined;
  pickerColor.value = industry.palette.value.accent;
  colorDraft.value = pickerColor.value;
  editingColor.value = true;
  nextTick(() => colorInputRef.value?.select());
}

function closeColorEditor() {
  if (!editingColor.value) return;
  editingColor.value = false;
  nextTick(() => customBtnRef.value?.focus({ preventScroll: true }));
}

function onHexInput(event: Event) {
  colorDraft.value = (event.target as HTMLInputElement).value;
  if (customHex.value) pickerColor.value = customHex.value;
}

function onPickerChange(value?: string | null) {
  const hex = normalizeHex(value);
  if (hex && hex !== pickerColor.value) {
    colorDraft.value = hex;
    pickerColor.value = hex;
  }
}

/* 持久化设置 */
function saveConfigure<T>(key: string, val: T) {
  $storage.configure = { ...$storage.configure, [key]: val };
}

function greyChange(value: boolean) {
  document.documentElement.classList.toggle("html-grey", value);
  saveConfigure("grey", value);
}

function weakChange(value: boolean) {
  document.documentElement.classList.toggle("html-weakness", value);
  saveConfigure("weak", value);
}

function tagsChange(value: boolean) {
  saveConfigure("hideTabs", value);
  emitter.emit("tagViewsChange", value as unknown as string);
}

function hideFooterChange(value: boolean) {
  saveConfigure("hideFooter", value);
}

function multiTagsCacheChange(value: boolean) {
  saveConfigure("multiTagsCache", value);
  useMultiTagsStoreHook().multiTagsCacheChange(value);
}

function changeTabs(value: string) {
  if (settings.tabsVal) return;
  markValue.value = value;
  saveConfigure("showModel", value);
  emitter.emit("tagViewsShowModel", value);
}

function logoChange(value: boolean) {
  logoVal.value = value;
  saveConfigure("showLogo", value);
  emitter.emit("logoChange", value);
}

function setStretch(value: number | boolean) {
  settings.stretch = value;
  saveConfigure("stretch", value);
}

function onLocaleChange(value: string) {
  if (value === "zh") translationCh();
  else translationEn();
}

/** 原地恢复默认偏好，不退出当前登录账号 */
function resetPreferencesInPlace() {
  const layout = layoutPreferences($config);
  const controls = defaultControls($config);
  $storage.layout = layout;
  $storage.configure = controls;
  industry.reset();
  setMode(layout.overallStyle);
  onLocaleChange($config.Locale ?? "zh");

  markValue.value = controls.showModel ?? "smart";
  logoVal.value = controls.showLogo ?? true;
  settings.greyVal = Boolean(controls.grey);
  settings.weakVal = Boolean(controls.weak);
  settings.tabsVal = Boolean(controls.hideTabs);
  settings.hideFooter = Boolean(controls.hideFooter);
  settings.multiTagsCache = Boolean(controls.multiTagsCache);
  settings.stretch = controls.stretch ?? false;

  document.documentElement.classList.toggle("html-grey", settings.greyVal);
  document.documentElement.classList.toggle("html-weakness", settings.weakVal);
  emitter.emit("tagViewsChange", settings.tabsVal as unknown as string);
  emitter.emit("tagViewsShowModel", markValue.value);
  emitter.emit("logoChange", logoVal.value);
  useMultiTagsStoreHook().multiTagsCacheChange(settings.multiTagsCache);
  ElMessage.success("已恢复默认界面偏好");
}

function goBack() {
  if (window.history.length > 1) router.back();
  else router.push("/");
}

const navItems: Array<{
  key: SectionKey;
  label: string;
  desc: string;
  icon: any;
  keywords: string;
}> = [
  {
    key: "appearance",
    label: "外观与主题",
    desc: "明暗模式 · 主题色",
    icon: Palette,
    keywords: "外观 主题 浅色 深色 暗黑 自动 颜色 配色 强调色 自定义"
  },
  {
    key: "display",
    label: "界面与显示",
    desc: "页签 · 页宽 · 视觉",
    icon: Layout,
    keywords: "界面 显示 页签 标签 宽度 自适应 固定 logo 页脚 缓存 灰度 色弱 无障碍"
  },
  {
    key: "locale",
    label: "语言与区域",
    desc: "显示语言",
    icon: Globe,
    keywords: "语言 区域 中文 英文 english locale"
  },
  {
    key: "tools",
    label: "快捷工具",
    desc: "搜索 · 刷新 · 全屏",
    icon: Tools,
    keywords: "工具 搜索 刷新 全屏 侧栏 折叠 暗黑"
  },
  {
    key: "shortcuts",
    label: "键盘快捷键",
    desc: "操作速查表",
    icon: Keyboard,
    keywords: "快捷键 键盘 command ctrl alt"
  }
];

const modeCards = computed(() => [
  {
    value: "light",
    label: t("panel.pureOverallStyleLight")
  },
  {
    value: "dark",
    label: t("panel.pureOverallStyleDark")
  },
  {
    value: "system",
    label: t("panel.pureOverallStyleSystem")
  }
]);

const tabCards = computed(() => [
  {
    value: "smart",
    label: t("panel.pureTagsStyleSmart")
  },
  {
    value: "card",
    label: t("panel.pureTagsStyleCard")
  },
  {
    value: "chrome",
    label: t("panel.pureTagsStyleChrome")
  }
]);

const localeCards = [
  {
    value: "zh",
    badge: "中",
    label: "简体中文",
    sub: "Simplified Chinese · zh-CN"
  },
  {
    value: "en",
    badge: "En",
    label: "English",
    sub: "English (US) · en-US"
  }
];

const switchRows = computed(() => [
  {
    key: "tabs",
    title: t("panel.pureHiddenTags"),
    desc: "隐藏顶部多页面标签栏，获得更大内容空间。",
    icon: TabIcon,
    checked: settings.tabsVal,
    onChange: (v: boolean) => {
      settings.tabsVal = v;
      tagsChange(v);
    }
  },
  {
    key: "footer",
    title: t("panel.pureHiddenFooter"),
    desc: "隐藏工作区底部版权信息条。",
    icon: FooterIcon,
    checked: settings.hideFooter,
    onChange: (v: boolean) => {
      settings.hideFooter = v;
      hideFooterChange(v);
    }
  },
  {
    key: "logo",
    title: t("panel.showLogo"),
    desc: "在左侧栏顶部展示系统 Logo 与名称。",
    icon: ImageIcon,
    checked: logoVal.value,
    onChange: (v: boolean) => logoChange(v)
  },
  {
    key: "cache",
    title: t("panel.pureMultiTagsCache"),
    desc: "刷新浏览器后自动保留已打开的页签。",
    icon: HistoryIcon,
    checked: settings.multiTagsCache,
    onChange: (v: boolean) => {
      settings.multiTagsCache = v;
      multiTagsCacheChange(v);
    }
  },
  {
    key: "grey",
    title: t("panel.pureGreyModel"),
    desc: "为整个控制台应用灰度滤镜效果。",
    icon: FilterIcon,
    checked: settings.greyVal,
    onChange: (v: boolean) => {
      settings.greyVal = v;
      greyChange(v);
    }
  },
  {
    key: "weak",
    title: t("panel.pureWeakModel"),
    desc: "提升界面对比度，辅助色觉障碍用户辨识。",
    icon: EyeIcon,
    checked: settings.weakVal,
    onChange: (v: boolean) => {
      settings.weakVal = v;
      weakChange(v);
    }
  }
]);

const shortcutGroups = [
  {
    title: "导航与检索",
    items: [
      { keys: ["⌘", "K"], desc: "打开菜单搜索（macOS）" },
      { keys: ["Ctrl", "K"], desc: "打开菜单搜索（Windows / Linux）" },
      { keys: ["⌘", "B"], desc: "折叠或展开左侧栏" },
      { keys: ["["], desc: "快速切换左侧栏展开状态" }
    ]
  },
  {
    title: "常用操作",
    items: [
      { keys: ["Alt", "R"], desc: "原地刷新当前业务页面" },
      { keys: ["Alt", "T"], desc: "一键切换浅色 / 深色模式" },
      { keys: ["?"], desc: "打开快捷键速查弹层" },
    ]
  }
];

const quickTools = computed(() => [
  {
    key: "search",
    title: "菜单搜索",
    desc: "快速定位并跳转至任意菜单页面。",
    badge: "⌘K / Ctrl+K",
    icon: Search,
    run: () => emitter.emit("owlOpenSearch")
  },
  {
    key: "refresh",
    title: "刷新当前页",
    desc: "不刷新整站，仅重新加载当前视图。",
    badge: "Alt+R",
    icon: Refresh,
    run: () => emitter.emit("owlRefreshView")
  },
  {
    key: "fullscreen",
    title: isFullscreen.value ? "退出全屏" : "进入全屏",
    desc: "隐藏浏览器栏，更专注查看宽表格与报表。",
    badge: "F11",
    active: isFullscreen.value,
    icon: isFullscreen.value ? FullscreenExit : Fullscreen,
    run: () => toggleFullscreen()
  },
  {
    key: "sidebar",
    title: appStore.sidebar.opened ? "折叠左侧栏" : "展开左侧栏",
    desc: "为数据列表腾出更多横向展示空间。",
    badge: "⌘B / Ctrl+B",
    active: !appStore.sidebar.opened,
    icon: Sidebar,
    run: () => appStore.toggleSideBar()
  },
  {
    key: "theme",
    title: isDark.value ? "切回浅色模式" : "切换深色模式",
    desc: "在日间明亮与夜间护眼之间快速切换。",
    badge: "Alt+T",
    active: isDark.value,
    icon: Contrast,
    run: () => toggleTheme()
  }
]);

const normalizedQuery = computed(() => query.value.trim().toLowerCase());
const searchMatches = computed(() => {
  if (!normalizedQuery.value) return [];
  return navItems.filter(
    item =>
      item.label.toLowerCase().includes(normalizedQuery.value) ||
      item.desc.toLowerCase().includes(normalizedQuery.value) ||
      item.keywords.toLowerCase().includes(normalizedQuery.value)
  );
});

const visibleSection = computed<SectionKey | null>(() => {
  if (!normalizedQuery.value) return activeSection.value;
  return searchMatches.value[0]?.key ?? null;
});

const isCustomWidth = computed(() => Boolean(settings.stretch));
const widthPx = computed(() =>
  isNumber(settings.stretch) ? settings.stretch : 1440
);

onBeforeMount(() => {
  settings.greyVal && document.documentElement.classList.add("html-grey");
  settings.weakVal && document.documentElement.classList.add("html-weakness");
});
</script>

<template>
  <div class="sp">
    <div class="sp-shell">
      <!-- 左侧设置导航栏 -->
      <aside class="sp-aside">
        <button type="button" class="sp-back" @click="goBack">
          <IconifyIconOffline :icon="ArrowLeft" />
          <span>返回上一页</span>
        </button>

        <div class="sp-aside-title">
          <h1>系统设置</h1>
        </div>

        <label class="sp-search">
          <IconifyIconOffline :icon="Search" />
          <input
            v-model="query"
            type="search"
            placeholder="搜索设置项…"
            aria-label="搜索设置项"
          />
          <button
            v-if="query"
            type="button"
            class="sp-search-clear"
            aria-label="清空搜索"
            @click="query = ''"
          >
            <IconifyIconOffline :icon="CloseIcon" />
          </button>
        </label>

        <nav class="sp-nav" aria-label="设置分类">
          <button
            v-for="item in navItems"
            :key="item.key"
            type="button"
            class="sp-nav-item"
            :title="item.desc"
            :class="{
              'is-active': !normalizedQuery && activeSection === item.key,
              'is-match':
                normalizedQuery &&
                searchMatches.some(match => match.key === item.key)
            }"
            @click="
              query = '';
              activeSection = item.key;
            "
          >
            <span class="sp-nav-icon">
              <IconifyIconOffline :icon="item.icon" />
            </span>
            <span class="sp-nav-text">
              <strong>{{ item.label }}</strong>
            </span>
          </button>
        </nav>

        <div class="sp-aside-foot">
          <el-popconfirm
            title="将外观、语言与显示选项恢复为默认值？（不会退出登录）"
            width="240"
            @confirm="resetPreferencesInPlace"
          >
            <template #reference>
              <button type="button" class="sp-foot-btn">
                <IconifyIconOffline :icon="Restart" />
                <span>恢复默认偏好</span>
              </button>
            </template>
          </el-popconfirm>
          <el-popconfirm
            title="清除本地缓存并退出登录？"
            width="220"
            @confirm="resetAndLogout"
          >
            <template #reference>
              <button type="button" class="sp-foot-btn is-danger">
                <IconifyIconOffline :icon="LogoutIcon" />
                <span>清除缓存并重登</span>
              </button>
            </template>
          </el-popconfirm>
        </div>
      </aside>

      <!-- 右侧内容面板 -->
      <main class="sp-main">
        <!-- 搜索空状态 -->
        <div v-if="normalizedQuery && !searchMatches.length" class="sp-empty">
          <IconifyIconOffline :icon="Search" />
          <strong>未找到与“{{ query }}”相关的设置</strong>
          <button type="button" class="sp-link-btn" @click="query = ''">
            清空搜索
          </button>
        </div>

        <Transition v-else name="sp-fade" mode="out-in">
          <!-- 外观与主题 -->
          <section
            v-if="visibleSection === 'appearance'"
            key="appearance"
            class="sp-panel"
          >
            <header class="sp-panel-head">
              <div>
                <h2>外观与主题</h2>
              </div>
            </header>

            <!-- 明暗模式缩略预览卡 -->
            <div class="sp-block">
              <div class="sp-block-head">
                <div>
                  <h3>整体风格</h3>
                </div>
              </div>
              <div class="sp-mode-grid" role="radiogroup" aria-label="整体风格">
                <button
                  v-for="card in modeCards"
                  :key="card.value"
                  type="button"
                  role="radio"
                  :aria-checked="mode === card.value"
                  class="sp-mode-card"
                  :class="{ 'is-selected': mode === card.value }"
                  @click="setMode(card.value as any)"
                >
                  <div class="sp-thumb" :class="`is-${card.value}`">
                    <div class="t-half t-light">
                      <span class="t-side"><i /><i /><i /></span>
                      <span class="t-body">
                        <b class="t-bar" />
                        <em class="t-card"><u /><u /></em>
                      </span>
                    </div>
                    <div
                      v-if="card.value === 'system'"
                      class="t-half t-dark t-split"
                    >
                      <span class="t-side"><i /><i /><i /></span>
                      <span class="t-body">
                        <b class="t-bar" />
                        <em class="t-card"><u /><u /></em>
                      </span>
                    </div>
                  </div>
                  <div class="sp-mode-meta">
                    <div>
                      <strong>{{ card.label }}</strong>
                    </div>
                    <span class="sp-radio-dot">
                      <IconifyIconOffline
                        v-if="mode === card.value"
                        :icon="Check"
                      />
                    </span>
                  </div>
                </button>
              </div>
            </div>

            <div class="sp-sep" />

            <!-- 主题色 -->
            <div class="sp-block">
              <div class="sp-block-head">
                <div>
                  <h3>主题强调色</h3>
                </div>
                <div class="sp-block-actions">
                  <button
                    v-if="industry.canUndo.value && !editingColor"
                    type="button"
                    class="sp-link-btn"
                    @click="industry.undo()"
                  >
                    <IconifyIconOffline :icon="UndoIcon" />
                    {{ t("panel.undo") }}
                  </button>
                  <button
                    v-if="industry.override.value && !editingColor"
                    type="button"
                    class="sp-link-btn"
                    @click="selectColor()"
                  >
                    <IconifyIconOffline :icon="Restart" />
                    {{ t("panel.resetColors") }}
                  </button>
                </div>
              </div>

              <div class="sp-color-layout">
                <div class="sp-color-preview">
                  <PalettePreview :palette="previewPalette" :dark="isDark" />
                  <div class="sp-color-caption">
                    <span
                      class="sp-color-chip"
                      :style="{ background: previewPalette.accent }"
                    />
                    <div>
                      <strong>{{ activeColorName }}</strong>
                      <code>{{ previewPalette.accent }}</code>
                    </div>
                    <span class="sp-status-pill">{{ colorStatusText }}</span>
                  </div>
                </div>

                <div
                  class="sp-swatch-grid"
                  role="radiogroup"
                  aria-label="主题强调色"
                  @mouseleave="hoveredIndustry = undefined"
                >
                  <button
                    v-for="(item, key) in industryPalettes"
                    :key="key"
                    type="button"
                    role="radio"
                    :aria-checked="industry.current.value === key"
                    class="sp-swatch-item"
                    :class="{ 'is-selected': industry.current.value === key }"
                    :style="{ '--sw': item.accent }"
                    @mouseenter="hoveredIndustry = key"
                    @mouseleave="hoveredIndustry = undefined"
                    @click="selectColor(key)"
                  >
                    <span class="sp-swatch-dot">
                      <IconifyIconOffline
                        v-if="industry.current.value === key"
                        :icon="Check"
                      />
                    </span>
                    <span class="sp-swatch-name">{{ industryLabel(key) }}</span>
                  </button>

                  <button
                    ref="customBtnRef"
                    type="button"
                    class="sp-swatch-item sp-swatch-custom"
                    :class="{
                      'is-selected':
                        !isIndustry(industry.current.value) || editingColor
                    }"
                    @click="
                      editingColor ? closeColorEditor() : openColorEditor()
                    "
                  >
                    <span class="sp-swatch-dot is-rainbow" />
                    <span class="sp-swatch-name">{{ t("panel.custom") }}</span>
                  </button>
                </div>
              </div>

              <form
                v-if="editingColor"
                class="sp-custom-editor"
                @submit.prevent="customHex && selectColor(customHex)"
                @keydown.esc.stop.prevent="closeColorEditor"
              >
                <div class="sp-editor-picker">
                  <ElColorPickerPanel
                    :border="false"
                    color-format="hex"
                    :model-value="pickerColor"
                    @update:model-value="onPickerChange"
                  />
                </div>
                <div class="sp-editor-side">
                  <strong>自定义 HEX 色值</strong>
                  <label class="sp-hex" :class="{ 'is-invalid': colorInvalid }">
                    <i :style="{ background: previewPalette.accent }" />
                    <input
                      ref="colorInputRef"
                      :value="colorDraft"
                      autocomplete="off"
                      spellcheck="false"
                      aria-label="HEX 色值"
                      @input="onHexInput"
                    />
                  </label>
                  <small :class="{ 'is-err': colorInvalid }">
                    {{
                      colorInvalid
                        ? t("panel.invalidColor")
                        : t("panel.contrastHint")
                    }}
                  </small>
                  <div class="sp-editor-btns">
                    <OwlButton intent="cancel" @click="closeColorEditor">
                      {{ t("panel.cancel") }}
                    </OwlButton>
                    <OwlButton
                      intent="apply"
                      type="primary"
                      native-type="submit"
                      :disabled="colorInvalid"
                    >
                      {{ t("panel.apply") }}
                    </OwlButton>
                  </div>
                </div>
              </form>
            </div>
          </section>

          <!-- 界面与显示 -->
          <section
            v-else-if="visibleSection === 'display'"
            key="display"
            class="sp-panel"
          >
            <header class="sp-panel-head">
              <div>
                <h2>界面与显示</h2>
              </div>
            </header>

            <!-- 页签风格 -->
            <div class="sp-block">
              <div class="sp-block-head">
                <div>
                  <h3>页签栏风格</h3>
                  <p v-if="settings.tabsVal">显示页签栏后可切换风格。</p>
                </div>
              </div>
              <div
                class="sp-tab-grid"
                :class="{ 'is-disabled': settings.tabsVal }"
              >
                <button
                  v-for="item in tabCards"
                  :key="item.value"
                  type="button"
                  class="sp-tab-card"
                  :class="{ 'is-selected': markValue === item.value }"
                  :disabled="settings.tabsVal"
                  @click="changeTabs(item.value)"
                >
                  <div class="sp-tab-thumb" :class="`is-${item.value}`">
                    <span class="tb-item" />
                    <span class="tb-item is-active" />
                    <span class="tb-item" />
                  </div>
                  <div class="sp-tab-meta">
                    <strong>{{ item.label }}</strong>
                  </div>
                </button>
              </div>
            </div>

            <div class="sp-sep" />

            <!-- 内容宽度 -->
            <div v-if="appStore.getViewportWidth > 1280" class="sp-block">
              <div class="sp-block-head">
                <div>
                  <h3>页面内容宽度</h3>
                </div>
              </div>
              <div class="sp-width-grid">
                <button
                  type="button"
                  class="sp-width-card"
                  :class="{ 'is-selected': !isCustomWidth }"
                  @click="setStretch(false)"
                >
                  <span class="sp-w-thumb is-fluid"><i /></span>
                  <span>
                    <strong>自适应</strong>
                  </span>
                </button>
                <button
                  type="button"
                  class="sp-width-card"
                  :class="{ 'is-selected': isCustomWidth }"
                  @click="setStretch(widthPx)"
                >
                  <span class="sp-w-thumb is-fixed"><i /></span>
                  <span>
                    <strong>固定宽度</strong>
                    <small>居中限制阅读宽</small>
                  </span>
                </button>
              </div>
              <div v-if="isCustomWidth" class="sp-slider-row">
                <span class="sp-slider-label">最大宽度</span>
                <el-slider
                  :model-value="widthPx"
                  :min="1280"
                  :max="1600"
                  :step="10"
                  :show-tooltip="false"
                  class="sp-slider"
                  @update:model-value="v => setStretch(Number(v))"
                />
                <span class="sp-slider-val">{{ widthPx }} px</span>
              </div>
            </div>

            <div v-if="appStore.getViewportWidth > 1280" class="sp-sep" />

            <!-- 显示开关列表 -->
            <div class="sp-block">
              <div class="sp-block-head">
                <div>
                  <h3>界面元素与无障碍</h3>
                </div>
              </div>
              <ul class="sp-switch-list">
                <li v-for="row in switchRows" :key="row.key">
                  <span class="sp-row-icon">
                    <IconifyIconOffline :icon="row.icon" />
                  </span>
                  <div class="sp-row-copy">
                    <strong>{{ row.title }}</strong>
                  </div>
                  <el-switch
                    :aria-label="row.title"
                    :title="row.desc"
                    :model-value="row.checked"
                    @change="v => row.onChange(Boolean(v))"
                  />
                </li>
              </ul>
            </div>
          </section>

          <!-- 语言与区域 -->
          <section
            v-else-if="visibleSection === 'locale'"
            key="locale"
            class="sp-panel"
          >
            <header class="sp-panel-head">
              <div>
                <h2>语言与区域</h2>
              </div>
            </header>

            <div class="sp-block">
              <div class="sp-locale-grid" role="radiogroup" aria-label="界面语言">
                <button
                  v-for="item in localeCards"
                  :key="item.value"
                  type="button"
                  role="radio"
                  :aria-checked="locale === item.value"
                  class="sp-locale-card"
                  :class="{ 'is-selected': locale === item.value }"
                  @click="onLocaleChange(item.value)"
                >
                  <span class="sp-locale-badge">{{ item.badge }}</span>
                  <div class="sp-locale-copy">
                    <strong>{{ item.label }}</strong>
                    <small>{{ item.sub }}</small>
                  </div>
                  <span class="sp-radio-dot">
                    <IconifyIconOffline
                      v-if="locale === item.value"
                      :icon="Check"
                    />
                  </span>
                </button>
              </div>
            </div>
          </section>

          <!-- 快捷工具 -->
          <section
            v-else-if="visibleSection === 'tools'"
            key="tools"
            class="sp-panel"
          >
            <header class="sp-panel-head">
              <div>
                <h2>快捷工具</h2>
              </div>
            </header>

            <div class="sp-block">
              <div class="sp-tool-grid">
                <button
                  v-for="tool in quickTools"
                  :key="tool.key"
                  type="button"
                  class="sp-tool-card"
                  :title="tool.desc"
                  :class="{ 'is-active': tool.active }"
                  @click="tool.run()"
                >
                  <span class="sp-tool-icon">
                    <IconifyIconOffline :icon="tool.icon" />
                  </span>
                  <strong>{{ tool.title }}</strong>
                  <kbd>{{ tool.badge }}</kbd>
                </button>
              </div>
            </div>
          </section>

          <!-- 键盘快捷键 -->
          <section
            v-else-if="visibleSection === 'shortcuts'"
            key="shortcuts"
            class="sp-panel"
          >
            <header class="sp-panel-head">
              <div>
                <h2>键盘快捷键</h2>
              </div>
            </header>

            <div class="sp-sc-wrap">
              <div
                v-for="group in shortcutGroups"
                :key="group.title"
                class="sp-sc-group"
              >
                <h3>{{ group.title }}</h3>
                <ul class="sp-sc-list">
                  <li v-for="item in group.items" :key="item.desc">
                    <span>{{ item.desc }}</span>
                    <div class="sp-sc-keys">
                      <kbd v-for="k in item.keys" :key="k">{{ k }}</kbd>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        </Transition>
      </main>
    </div>
  </div>
</template>

<style scoped lang="scss">
.sp {
  min-height: calc(100vh - 130px);
  padding: 6px 4px 28px;
}

.sp-shell {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: 20px;
  max-width: 1180px;
  margin: 0 auto;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
}

/* 左侧导航栏 */
.sp-aside {
  position: sticky;
  top: 12px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 14px;
  border-radius: 16px;
  background: var(--owl-surface);
  border: 1px solid var(--owl-line);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);

  @media (max-width: 900px) {
    position: static;
  }
}

.sp-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  padding: 4px 8px 4px 4px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--el-text-color-secondary);
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color var(--owl-motion), color var(--owl-motion);

  svg {
    width: 15px;
    height: 15px;
  }

  &:hover {
    background: var(--owl-heading);
    color: var(--el-text-color-primary);
  }
}

.sp-aside-title {
  padding: 0 4px;

  h1 {
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--el-text-color-primary);
  }

  p {
    margin-top: 2px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
  }
}

.sp-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--owl-line);
  background: var(--owl-heading);
  color: var(--el-text-color-secondary);
  transition: border-color var(--owl-motion), background-color var(--owl-motion);

  &:focus-within {
    background: var(--owl-surface);
    border-color: var(--owl-link);
  }

  svg {
    width: 15px;
    height: 15px;
    flex: none;
  }

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--el-text-color-primary);
    font-size: 13px;

    &::placeholder {
      color: var(--el-text-color-placeholder);
    }

    &::-webkit-search-cancel-button {
      display: none;
    }
  }
}

.sp-search-clear {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  cursor: pointer;

  svg {
    width: 12px;
    height: 12px;
  }
}

.sp-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;

  @media (max-width: 900px) {
    flex-direction: row;
    overflow-x: auto;
    padding-bottom: 2px;
  }
}

.sp-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--owl-motion), color var(--owl-motion);

  @media (max-width: 900px) {
    width: auto;
    flex: none;
  }

  &:hover {
    background: var(--owl-heading);
  }

  &.is-active,
  &.is-match {
    background: var(--owl-highlight);

    .sp-nav-icon {
      background: var(--owl-surface);
      color: var(--owl-link);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
    }

    strong {
      color: var(--owl-link);
    }
  }
}

.sp-nav-icon {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 8px;
  background: var(--owl-heading);
  color: var(--el-text-color-secondary);
  transition: all var(--owl-motion);

  svg {
    width: 16px;
    height: 16px;
  }
}

.sp-nav-text {
  display: flex;
  flex-direction: column;
  min-width: 0;

  strong {
    font-size: 13.5px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--el-text-color-primary);
    white-space: nowrap;
  }

  small {
    margin-top: 1px;
    font-size: 11.5px;
    color: var(--el-text-color-secondary);
    white-space: nowrap;

    @media (max-width: 900px) {
      display: none;
    }
  }
}

.sp-aside-foot {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 12px;
  border-top: 1px solid var(--owl-line);

  @media (max-width: 900px) {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 8px;
  }
}

.sp-foot-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--el-text-color-regular);
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color var(--owl-motion), color var(--owl-motion);

  @media (max-width: 900px) {
    width: auto;
  }

  svg {
    width: 14px;
    height: 14px;
  }

  &:hover {
    background: var(--owl-heading);
    color: var(--el-text-color-primary);
  }

  &.is-danger:hover {
    background: color-mix(in srgb, var(--el-color-danger) 10%, transparent);
    color: var(--el-color-danger);
  }
}

/* 右侧内容区 */
.sp-main {
  min-width: 0;
}

.sp-panel {
  border-radius: 16px;
  background: var(--owl-surface);
  border: 1px solid var(--owl-line);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  overflow: hidden;
}

.sp-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 28px 18px;
  border-bottom: 1px solid var(--owl-line);

  h2 {
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--el-text-color-primary);
  }

  p {
    margin-top: 4px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }
}

.sp-block {
  padding: 22px 28px;

  @media (max-width: 640px) {
    padding: 18px;
  }
}

.sp-block-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;

  h3 {
    font-size: 14.5px;
    font-weight: 650;
    color: var(--el-text-color-primary);
  }

  p {
    margin-top: 2px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
  }
}

.sp-block-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.sp-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--owl-link);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color var(--owl-motion);

  svg {
    width: 14px;
    height: 14px;
  }

  &:hover {
    background: var(--owl-highlight);
  }
}

.sp-sep {
  height: 1px;
  margin: 0 28px;
  background: var(--owl-line);
}

/* 明暗模式预览卡 */
.sp-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 680px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.sp-mode-card {
  display: flex;
  flex-direction: column;
  padding: 10px;
  border-radius: 13px;
  border: 1.5px solid var(--owl-line);
  background: var(--owl-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--owl-motion), box-shadow var(--owl-motion),
    transform var(--owl-motion);

  &:hover {
    border-color: color-mix(in srgb, var(--owl-link) 40%, var(--owl-line));
    transform: translateY(-1px);
  }

  &.is-selected {
    border-color: var(--owl-link);
    background: color-mix(in srgb, var(--owl-highlight) 55%, var(--owl-surface));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--owl-link) 14%, transparent);
  }
}

.sp-thumb {
  position: relative;
  height: 82px;
  border-radius: 9px;
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.08);
}

.t-half {
  position: absolute;
  inset: 0;
  display: flex;
  gap: 5px;
  padding: 7px;
  background: #f1f5f9;

  .t-side {
    display: flex;
    flex-direction: column;
    gap: 5px;
    width: 24%;
    padding: 6px 5px;
    border-radius: 5px;
    background: #ffffff;

    i {
      display: block;
      height: 5px;
      border-radius: 3px;
      background: #e2e8f0;

      &:first-child {
        background: var(--owl-brand, #409eff);
        opacity: 0.9;
      }
    }
  }

  .t-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .t-bar {
    height: 11px;
    border-radius: 4px;
    background: #ffffff;
  }

  .t-card {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 7px;
    border-radius: 5px;
    background: #ffffff;
    font-style: normal;

    u {
      display: block;
      height: 6px;
      border-radius: 3px;
      background: #e2e8f0;
      text-decoration: none;

      &:first-child {
        width: 55%;
        background: color-mix(in srgb, var(--owl-brand, #409eff) 35%, #e2e8f0);
      }
    }
  }
}

.sp-thumb.is-dark .t-half,
.t-half.t-dark {
  background: #0d111a;

  .t-side,
  .t-bar,
  .t-card {
    background: #171d29;
  }

  .t-side i,
  .t-card u {
    background: #283144;
  }

  .t-side i:first-child {
    background: var(--owl-brand, #409eff);
  }

  .t-card u:first-child {
    background: color-mix(in srgb, var(--owl-brand, #409eff) 45%, #283144);
  }
}

.t-half.t-split {
  clip-path: polygon(52% 0, 100% 0, 100% 100%, 42% 100%);
}

.sp-mode-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding: 0 2px;

  strong {
    display: block;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  small {
    display: block;
    margin-top: 1px;
    font-size: 11.5px;
    color: var(--el-text-color-secondary);
  }
}

.sp-radio-dot {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 50%;
  border: 1.5px solid var(--el-border-color);
  color: #fff;
  transition: all var(--owl-motion);

  svg {
    width: 13px;
    height: 13px;
  }
}

.is-selected .sp-radio-dot {
  border-color: var(--owl-link);
  background: var(--owl-link);
}

/* 主题色 */
.sp-color-layout {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: 18px;
  align-items: center;

  @media (max-width: 780px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.sp-color-preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 13px;
  border: 1px solid var(--owl-line);
  background: var(--owl-heading);

  :deep(.sample) {
    width: 100%;
    max-width: none;
  }
}

.sp-color-caption {
  display: flex;
  align-items: center;
  gap: 9px;

  strong {
    display: block;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--el-text-color-primary);
  }

  code {
    font-family: ui-monospace, Menlo, Consolas, monospace;
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }
}

.sp-color-chip {
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 7px;
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.1);
}

.sp-status-pill {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  color: var(--owl-link);
  background: var(--owl-highlight);
  white-space: nowrap;
}

.sp-swatch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: 10px;
}

.sp-swatch-item {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 44px;
  padding: 0 12px;
  border-radius: 11px;
  border: 1.5px solid var(--owl-line);
  background: var(--owl-surface);
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color var(--owl-motion), background-color var(--owl-motion),
    transform var(--owl-motion);

  &:hover {
    border-color: var(--sw, var(--owl-link));
    transform: translateY(-1px);
  }

  &.is-selected {
    border-color: var(--sw, var(--owl-link));
    background: var(--owl-highlight);
    font-weight: 600;
  }
}

.sp-swatch-dot {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 50%;
  background: var(--sw, var(--owl-link));
  color: #fff;
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.12);

  svg {
    width: 12px;
    height: 12px;
  }

  &.is-rainbow {
    background: conic-gradient(
      #ef4444,
      #f59e0b,
      #10b981,
      #06b6d4,
      #3b82f6,
      #8b5cf6,
      #ef4444
    );
  }
}

.sp-swatch-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 自定义色编辑器 */
.sp-custom-editor {
  display: grid;
  grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
  gap: 20px;
  margin-top: 16px;
  padding: 18px;
  border-radius: 13px;
  border: 1px solid var(--owl-line);
  background: var(--owl-heading);

  @media (max-width: 720px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.sp-editor-picker {
  :deep(.el-color-picker-panel) {
    width: 100%;
    padding: 0;
    background: transparent;
  }
  :deep(.el-color-picker-panel__footer) {
    display: none;
  }
  :deep(.el-color-svpanel) {
    width: calc(100% - 24px);
    height: 148px;
    border-radius: 8px;
  }
  :deep(.el-color-hue-slider) {
    height: 148px;
    border-radius: 6px;
  }
}

.sp-editor-side {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;

  strong {
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  p {
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--el-text-color-secondary);
  }

  small {
    font-size: 12px;
    color: var(--el-text-color-secondary);

    &.is-err {
      color: var(--el-color-danger);
    }
  }
}

.sp-hex {
  display: flex;
  align-items: center;
  gap: 9px;
  max-width: 240px;
  height: 38px;
  padding: 0 11px;
  margin-top: 4px;
  border-radius: 9px;
  border: 1px solid var(--el-border-color);
  background: var(--owl-surface);

  &:focus-within {
    border-color: var(--owl-link);
  }

  &.is-invalid {
    border-color: var(--el-color-danger);
  }

  i {
    width: 18px;
    height: 18px;
    flex: none;
    border-radius: 5px;
    border: 1px solid var(--owl-line);
  }

  input {
    width: 100%;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--el-text-color-primary);
    font-family: ui-monospace, Menlo, Consolas, monospace;
    font-size: 14px;
  }
}

.sp-editor-btns {
  display: flex;
  gap: 8px;
  margin-top: 6px;
}

/* 页签风格预览卡 */
.sp-tab-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;

  &.is-disabled {
    opacity: 0.55;
    pointer-events: none;
  }

  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.sp-tab-card {
  display: flex;
  flex-direction: column;
  padding: 10px;
  border-radius: 12px;
  border: 1.5px solid var(--owl-line);
  background: var(--owl-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--owl-motion), box-shadow var(--owl-motion);

  &:hover {
    border-color: color-mix(in srgb, var(--owl-link) 40%, var(--owl-line));
  }

  &.is-selected {
    border-color: var(--owl-link);
    background: color-mix(in srgb, var(--owl-highlight) 50%, var(--owl-surface));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--owl-link) 14%, transparent);
  }
}

.sp-tab-thumb {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  height: 44px;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--owl-heading);
  border-bottom: 1px solid var(--owl-line);

  .tb-item {
    width: 44px;
    height: 18px;
    background: color-mix(in srgb, var(--el-text-color-secondary) 18%, transparent);
    border-radius: 4px;
  }

  &.is-smart {
    align-items: center;

    .tb-item.is-active {
      position: relative;
      background: color-mix(in srgb, var(--owl-link) 16%, transparent);

      &::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -13px;
        height: 2.5px;
        border-radius: 2px;
        background: var(--owl-link);
      }
    }
  }

  &.is-card {
    align-items: center;

    .tb-item {
      height: 22px;
      border-radius: 6px;
      border: 1px solid var(--owl-line);
      background: var(--owl-surface);

      &.is-active {
        border-color: var(--owl-link);
        background: var(--owl-highlight);
      }
    }
  }

  &.is-chrome {
    align-items: flex-end;

    .tb-item {
      height: 24px;
      border-radius: 8px 8px 0 0;

      &.is-active {
        background: var(--owl-surface);
        box-shadow: 0 -1px 0 var(--owl-line), 1px 0 0 var(--owl-line),
          -1px 0 0 var(--owl-line);
        position: relative;

        &::after {
          content: "";
          position: absolute;
          left: 8px;
          right: 8px;
          top: 9px;
          height: 5px;
          border-radius: 3px;
          background: color-mix(in srgb, var(--owl-link) 60%, transparent);
        }
      }
    }
  }
}

.sp-tab-meta {
  margin-top: 9px;
  padding: 0 2px;

  strong {
    display: block;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  small {
    font-size: 11.5px;
    color: var(--el-text-color-secondary);
  }
}

/* 内容宽度 */
.sp-width-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.sp-width-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px 16px;
  border-radius: 12px;
  border: 1.5px solid var(--owl-line);
  background: var(--owl-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--owl-motion), box-shadow var(--owl-motion);

  &:hover {
    border-color: color-mix(in srgb, var(--owl-link) 40%, var(--owl-line));
  }

  &.is-selected {
    border-color: var(--owl-link);
    background: color-mix(in srgb, var(--owl-highlight) 50%, var(--owl-surface));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--owl-link) 14%, transparent);
  }

  strong {
    display: block;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  small {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.sp-w-thumb {
  display: grid;
  place-items: center;
  width: 56px;
  height: 36px;
  padding: 4px;
  flex: none;
  border-radius: 7px;
  border: 1px solid var(--owl-line);
  background: var(--owl-heading);

  i {
    display: block;
    height: 100%;
    border-radius: 4px;
    background: color-mix(in srgb, var(--owl-link) 45%, transparent);
  }

  &.is-fluid i {
    width: 100%;
  }

  &.is-fixed i {
    width: 56%;
  }
}

.sp-slider-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 14px;
  padding: 12px 16px;
  border-radius: 11px;
  background: var(--owl-heading);
}

.sp-slider-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-regular);
  white-space: nowrap;
}

.sp-slider {
  flex: 1;
}

.sp-slider-val {
  min-width: 68px;
  padding: 3px 9px;
  border-radius: 7px;
  background: var(--owl-surface);
  border: 1px solid var(--owl-line);
  text-align: center;
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--owl-link);
}

/* 开关列表 */
.sp-switch-list {
  display: flex;
  flex-direction: column;

  li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 13px 0;
    border-bottom: 1px solid var(--owl-line);

    &:first-child {
      padding-top: 4px;
    }

    &:last-child {
      border-bottom: 0;
      padding-bottom: 2px;
    }
  }
}

.sp-row-icon {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 9px;
  background: var(--owl-heading);
  color: var(--el-text-color-secondary);

  svg {
    width: 17px;
    height: 17px;
  }
}

.sp-row-copy {
  flex: 1;
  min-width: 0;

  strong {
    display: block;
    font-size: 13.5px;
    font-weight: 550;
    color: var(--el-text-color-primary);
  }

  small {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

/* 语言卡片 */
.sp-locale-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.sp-locale-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  border-radius: 13px;
  border: 1.5px solid var(--owl-line);
  background: var(--owl-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--owl-motion), box-shadow var(--owl-motion),
    transform var(--owl-motion);

  &:hover {
    border-color: color-mix(in srgb, var(--owl-link) 40%, var(--owl-line));
    transform: translateY(-1px);
  }

  &.is-selected {
    border-color: var(--owl-link);
    background: color-mix(in srgb, var(--owl-highlight) 55%, var(--owl-surface));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--owl-link) 14%, transparent);
  }
}

.sp-locale-badge {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 12px;
  background: var(--owl-heading);
  color: var(--owl-link);
  font-size: 18px;
  font-weight: 700;
}

.is-selected .sp-locale-badge {
  background: var(--owl-link);
  color: #fff;
}

.sp-locale-copy {
  flex: 1;
  min-width: 0;

  strong {
    display: block;
    font-size: 15px;
    font-weight: 650;
    color: var(--el-text-color-primary);
  }

  small {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

/* 快捷工具 */
.sp-tool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 12px;
}

.sp-tool-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  color: var(--el-text-color-primary);
  border-radius: var(--owl-radius-card);
  border: 1px solid var(--owl-line);
  background: var(--owl-surface);
  cursor: pointer;
  transition: border-color var(--owl-motion), background var(--owl-motion);

  &:hover, &:focus-visible { border-color: var(--owl-link); }
  &.is-active { background: var(--owl-highlight); }
  strong { font-size: var(--owl-text-base); font-weight: 600; }
  kbd { margin-left: auto; font-size: 12px; color: var(--el-text-color-secondary); }
}

.sp-tool-icon {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--owl-radius-md);
  background: var(--owl-heading);
  color: var(--owl-link);
  svg { width: 18px; height: 18px; }
}

/* 键盘快捷键 */
.sp-sc-wrap {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px 32px;
  padding: 22px 28px;

  @media (max-width: 720px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 18px;
  }
}

.sp-sc-group {
  h3 {
    margin-bottom: 10px;
    font-size: 12px;
    font-weight: 650;
    letter-spacing: 0.04em;
    color: var(--el-text-color-secondary);
  }
}

.sp-sc-list {
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: 1px solid var(--owl-line);
  overflow: hidden;

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 14px;
    border-bottom: 1px solid var(--owl-line);
    font-size: 13px;
    color: var(--el-text-color-regular);
    background: var(--owl-surface);

    &:last-child {
      border-bottom: 0;
    }

    &:hover {
      background: var(--owl-heading);
    }
  }
}

.sp-sc-keys {
  display: flex;
  gap: 5px;
  flex: none;
}

kbd {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 23px;
  padding: 0 7px;
  border-radius: 6px;
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  background: var(--owl-surface);
  border: 1px solid var(--el-border-color);
  box-shadow: 0 1px 0 var(--el-border-color);
}

/* 搜索空态 */
.sp-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 72px 24px;
  border-radius: 16px;
  background: var(--owl-surface);
  border: 1px solid var(--owl-line);
  text-align: center;

  svg {
    width: 32px;
    height: 32px;
    color: var(--el-text-color-placeholder);
  }

  strong {
    font-size: 15px;
    color: var(--el-text-color-primary);
  }

  p {
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }
}

/* 切换动效 */
.sp-fade-enter-active,
.sp-fade-leave-active {
  transition: opacity 150ms ease, transform 150ms ease;
}
.sp-fade-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.sp-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>

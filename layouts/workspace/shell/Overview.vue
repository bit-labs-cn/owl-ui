<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { colors, matchPages, type Page, type Visit, type Area } from "./navigation";
import PageIcon from "./PageIcon.vue";
import Icon from "./Icon.vue";
import { useDisplay } from "../state/useDisplay";
const { text, en } = useDisplay();

const props = defineProps<{
  pages: Page[];
  areas: Area[];
  visits: Visit[];
  favorites: Page[];
  recent: (Page & { time: number })[];
  now: Date;
}>();
const tab = defineModel<string>("tab", { required: true });
defineEmits<{ pin: [path: string]; open: [path: string]; find: [] }>();
const days = ref(7);
const filter = ref("");
watch(tab, () => (filter.value = ""));
const listMode = ref("all");
const chartMode = ref("pages");
const tabs = computed(() => [
  { key: "summary", title: text("概览", "Summary"), icon: "grid" },
  { key: "recent", title: text("最近访问", "Recent"), icon: "history" },
  { key: "stars", title: text("我的收藏", "Favorites"), icon: "star" },
  { key: "all", title: text("全部页面", "All pages"), icon: "stack" }
]);
const pins = computed(() => new Set(props.favorites.map(p => p.path)));
const visible = computed(() => new Set(props.pages.map(p => p.path)));
const activity = computed(() => {
  const start = new Date(props.now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days.value + 1);
  return props.visits.filter(v => v.time >= start.getTime() && visible.value.has(v.path));
});
const visited = computed(() => new Set(activity.value.map(v => v.path)));
const metrics = computed(() => [
  {
    name: text("可访问页面", "Available pages"),
    value: props.pages.length,
    icon: "file",
    color: colors[0],
    key: "all",
    note: props.areas.length + text(" 个模块", " modules")
  },
  {
    name: text("访问次数", "Visits"),
    value: activity.value.length,
    icon: "work",
    color: colors[1],
    key: "recent",
    note: en.value
      ? visited.value.size + " pages visited"
      : "访问过 " + visited.value.size + " 个页面"
  },
  {
    name: text("已收藏页面", "Favorites"),
    value: props.favorites.length,
    icon: "pinned",
    color: colors[3],
    key: "stars",
    note:
      text("分布在 ", "") +
      new Set(props.favorites.map(p => p.group)).size +
      text(" 个分组", " groups")
  }
]);
const buckets = computed(() => [
  {
    label: text("收藏页", "Favorites"),
    color: colors[0],
    value: props.favorites.filter(p => visited.value.has(p.path)).length
  },
  {
    label: text("其他页", "Other visits"),
    color: colors[1],
    value: [...visited.value].filter(p => !pins.value.has(p)).length
  },
  {
    label: text("未访问", "Unvisited"),
    color: "var(--ws-soft)",
    value: props.pages.filter(p => !visited.value.has(p.path)).length
  }
]);
const stats = computed(() =>
  props.areas.map((area, index) => {
    const pages = props.pages.filter(page => page.module === area.key);
    const hits = pages.filter(p => visited.value.has(p.path)).length;
    return {
      key: area.key,
      title: area.title,
      count: pages.length,
      hits,
      color: colors[index % colors.length]
    };
  })
);
const groups = computed(() => {
  const totals = new Map<string, { key: string; title: string; value: number }>();
  for (const page of props.pages) {
    const key = page.module + "/" + page.group;
    const group = totals.get(key) ?? { key, title: page.group, value: 0 };
    group.value +=
      chartMode.value === "pages"
        ? 1
        : activity.value.filter(entry => entry.path === page.path).length;
    totals.set(key, group);
  }
  return [...totals.values()]
    .filter(group => group.value)
    .sort((a, b) => b.value - a.value)
    .slice(0, 4);
});
const recentList = computed(() =>
  props.recent
    .filter(
      page =>
        visited.value.has(page.path) && (listMode.value === "all" || pins.value.has(page.path))
    )
    .slice(0, 6)
);
const directory = computed(() =>
  matchPages(
    tab.value === "stars" ? props.favorites : tab.value === "recent" ? props.recent : props.pages,
    filter.value
  )
);
function stamp(time: number) {
  const minutes = Math.max(0, Math.floor((props.now.getTime() - time) / 60000));
  if (minutes < 1) return text("刚刚", "Just now");
  if (minutes < 60) return minutes + text(" 分钟前", " min ago");
  if (minutes < 1440) return Math.floor(minutes / 60) + text(" 小时前", " h ago");
  return new Date(time).toLocaleDateString(en.value ? "en-US" : "zh-CN");
}
</script>

<template>
  <div class="ws-overview">
    <div class="ws-work-title">
      <Icon name="work" />
      <h1>{{ text("我的工作台", "My workspace") }}</h1>
      <span v-if="recent.length"><Icon name="clock" />{{ stamp(recent[0].time) }}</span>
      <div class="ws-dots">
        <PageIcon v-for="page in recent.slice(0, 3)" :key="page.path" :page="page" />
      </div>
    </div>
    <div class="ws-tabs" :aria-label="text('工作台视图', 'Workspace views')">
      <button
        v-for="item in tabs"
        :key="item.key"
        :class="{ selected: tab === item.key }"
        :aria-pressed="tab === item.key"
        @click="tab = item.key"
      >
        <Icon :name="item.icon" />{{ item.title }}
      </button>
    </div>

    <div v-if="tab === 'summary'" class="ws-content">
      <section>
        <div class="ws-section-title">
          <h2>{{ text("工作概览", "Overview") }}</h2>
          <label class="ws-plain ws-range">
            <Icon name="calendar" />
            <select v-model.number="days" :aria-label="text('访问统计时间范围', 'Visit period')">
              <option :value="1">{{ text("今天", "Today") }}</option>
              <option :value="7">{{ text("近 7 天", "Last 7 days") }}</option>
              <option :value="30">{{ text("近 30 天", "Last 30 days") }}</option>
            </select>
          </label>
        </div>
        <div class="ws-metrics">
          <button
            v-for="item in metrics"
            :key="item.name"
            class="ws-card ws-metric"
            :style="{ '--tint': item.color }"
            @click="tab = item.key"
          >
            <span>{{ item.name }}<Icon :name="item.icon" /></span>
            <strong>{{ item.value }}</strong>
            <small><Icon name="up" />{{ item.note }}</small>
          </button>
        </div>
      </section>

      <section>
        <div class="ws-section-title">
          <h2>{{ text("模块概览", "Modules") }}</h2>
          <small><Icon name="stack" />{{ pages.length }} {{ text("个页面", "pages") }}</small>
        </div>
        <div class="ws-card ws-modules">
          <div v-for="item in stats" :key="item.key" class="ws-module">
            <div
              class="ws-ring"
              :style="{ '--tint': item.color, '--percent': (100 * item.hits) / item.count + '%' }"
            >
              <b>{{ item.count }}</b>
            </div>
            <span
              ><b>{{ item.title }}</b
              ><small>{{ text("已访问 ", "Visited ") + item.hits + text(" 个", "") }}</small></span
            >
          </div>
        </div>
      </section>

      <div class="ws-charts">
        <section class="ws-card ws-coverage">
          <div class="ws-section-title">
            <h3>{{ text("访问覆盖率", "Page coverage") }}</h3>
            <small
              ><Icon name="eye" />{{
                pages.length ? Math.round((visited.size / pages.length) * 100) : 0
              }}%</small
            >
          </div>
          <div class="ws-total">
            {{ visited.size }}<small>/ {{ pages.length }} {{ text("页", "pages") }}</small>
          </div>
          <div class="ws-sections">
            <span v-for="bucket in buckets" :key="bucket.label"
              ><b>{{ bucket.value }}</b> {{ bucket.label }}</span
            >
          </div>
          <div class="ws-track">
            <span
              v-for="bucket in buckets.filter(b => b.value)"
              :key="bucket.label"
              :style="{ flex: bucket.value, '--tint': bucket.color }"
            />
          </div>
          <div class="ws-legend" aria-hidden="true">
            <span v-for="bucket in buckets" :key="bucket.label" :style="{ '--tint': bucket.color }"
              >{{ pages.length ? Math.round((100 * bucket.value) / pages.length) : 0 }}%</span
            >
          </div>
        </section>

        <section class="ws-card ws-frequency">
          <div class="ws-section-title">
            <h3>{{ text("分组排行", "Top groups") }}</h3>
            <div class="ws-segment">
              <button :class="{ selected: chartMode === 'pages' }" @click="chartMode = 'pages'">
                {{ text("页面数", "Pages") }}
              </button>
              <button :class="{ selected: chartMode === 'visits' }" @click="chartMode = 'visits'">
                {{ text("访问量", "Visits") }}
              </button>
            </div>
          </div>
          <div v-if="groups.length" class="ws-bars">
            <div
              v-for="(bar, i) in groups"
              :key="bar.key"
              :style="{ '--tint': colors[i] }"
              :title="
                bar.title +
                ' · ' +
                bar.value +
                (chartMode === 'pages' ? text(' 页', ' pages') : text(' 次', ' visits'))
              "
            >
              <div>
                <b
                  :style="{
                    height: Math.max(bar.value ? 18 : 0, (bar.value / groups[0].value) * 100) + '%'
                  }"
                  >{{ bar.value || "" }}</b
                >
              </div>
              <span>{{ bar.title }}</span>
            </div>
          </div>
          <button v-else class="ws-chart-empty" @click="tab = 'all'">
            <Icon name="grid" />{{ text("浏览全部页面", "Browse all pages") }}<Icon name="arrow" />
          </button>
        </section>
      </div>

      <section>
        <div class="ws-section-title">
          <h2>{{ text("最近访问", "Recent") }}</h2>
          <div class="ws-segment">
            <button :class="{ selected: listMode === 'all' }" @click="listMode = 'all'">
              {{ text("全部", "All") }}
            </button>
            <button :class="{ selected: listMode === 'stars' }" @click="listMode = 'stars'">
              {{ text("已收藏", "Starred") }}
            </button>
          </div>
          <button
            class="ws-link"
            @click="
              tab = 'recent';
              filter = '';
            "
          >
            {{ text("查看全部", "View all") }}
          </button>
        </div>
        <div v-for="page in recentList" :key="page.path" class="ws-activity">
          <button @click="$emit('open', page.path)">
            <PageIcon :page="page" />
            <span
              ><b>{{ page.title }}</b
              ><small>{{ stamp(page.time) }}</small></span
            >
            <span class="ws-chip" :style="{ '--tint': page.color }">{{ page.group }}</span>
          </button>
          <button
            class="ws-icon-btn"
            :title="pins.has(page.path) ? text('移出收藏', 'Unstar') : text('收藏', 'Star')"
            :aria-label="text('收藏 ', 'Star ') + page.title"
            :aria-pressed="pins.has(page.path)"
            @click="$emit('pin', page.path)"
          >
            <Icon :name="pins.has(page.path) ? 'pinned' : 'star'" />
          </button>
        </div>
        <div v-if="!recentList.length" class="ws-empty">
          {{ text("暂无访问记录", "No recent visits") }}
          <button
            class="ws-link"
            @click="
              tab = 'all';
              filter = '';
            "
          >
            {{ text("浏览全部页面 →", "Browse all pages →") }}
          </button>
        </div>
      </section>
    </div>

    <div v-else class="ws-content">
      <div class="ws-section-title">
        <h2>{{ tabs.find(t => t.key === tab)?.title }}</h2>
          <label class="ws-input">
            <input
              v-model="filter"
              :placeholder="text('筛选页面', 'Filter pages')"
              :aria-label="text('筛选页面', 'Filter pages')"
            />
          </label>
        <button v-if="tab === 'stars'" class="ws-plain solid" @click="$emit('find')">
          <Icon name="add" />{{ text("添加", "Add") }}
        </button>
      </div>
      <div v-for="page in directory" :key="page.path" class="ws-activity">
        <button @click="$emit('open', page.path)">
          <PageIcon :page="page" /><span
            ><b>{{ page.title }}</b
            ><small>{{ page.group }}</small></span
          >
        </button>
        <button
          class="ws-icon-btn"
          :title="pins.has(page.path) ? text('移出收藏', 'Unstar') : text('收藏', 'Star')"
          :aria-label="text('收藏 ', 'Star ') + page.title"
          :aria-pressed="pins.has(page.path)"
          @click="$emit('pin', page.path)"
        >
          <Icon :name="pins.has(page.path) ? 'pinned' : 'star'" />
        </button>
      </div>
      <p v-if="!directory.length" class="ws-empty">
        {{ filter ? text("没有匹配的页面", "No matching pages") : text("暂无记录", "No entries") }}
      </p>
    </div>
  </div>
</template>

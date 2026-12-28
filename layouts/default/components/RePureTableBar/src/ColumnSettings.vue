<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import Sortable from "sortablejs";
import { reorderColumns } from "./columnOrder";
import Check from "@iconify-icons/ri/check-line";
import EyeOff from "@iconify-icons/ri/eye-off-line";
import Lock from "@iconify-icons/ri/lock-line";
import DragIcon from "../../../../../assets/table-bar/drag.svg?component";
import { transformI18n } from "../../../../../src/app/plugins/i18n";

const props = defineProps<{ columns: TableColumnList }>();
const emit = defineEmits<{
  change: [columns: TableColumnList];
  reset: [];
}>();
const { t } = useI18n();
const list = ref<HTMLElement>();
let sortable: Sortable | undefined;

const entries = computed(() => props.columns.map((column, index) => ({
  index,
  label: transformI18n(column.label),
  hidden: typeof column.hide === "function" ? column.hide() : Boolean(column.hide),
  fixed: Boolean(column.fixed)
})));
const visible = computed(() => entries.value.filter(entry => !entry.hidden));
const hidden = computed(() => entries.value.filter(entry => entry.hidden));

function toggle(index: number) {
  const columns = props.columns.slice();
  columns[index] = { ...columns[index], hide: !entries.value[index].hidden };
  emit("change", columns);
}

function move(from: number, to: number) {
  const result = reorderColumns(props.columns, visible.value, from, to);
  if (result !== props.columns) emit("change", result);
}

onMounted(() => {
  sortable = Sortable.create(list.value!, {
    animation: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160,
    handle: ".drag-handle",
    onMove: event => !event.related.classList.contains("fixed-column"),
    onEnd({ item, from, oldIndex, newIndex }) {
      if (oldIndex == null || newIndex == null || oldIndex === newIndex) return;
      // 先还原拖拽产生的 DOM 改动，让 Vue 按新的列顺序渲染。
      item.remove();
      from.insertBefore(item, from.children[oldIndex] ?? null);
      move(oldIndex, newIndex);
    }
  });
});
onBeforeUnmount(() => sortable?.destroy());
</script>

<template>
  <div class="column-settings">
    <header>
      <strong>{{ t("tableTools.columns") }}</strong>
      <OwlButton intent="reset" link type="primary" @click="emit('reset')">{{ t("tableTools.reset") }}</OwlButton>
    </header>
    <div class="column-scroll">
      <h4>{{ t("tableTools.shown") }} · {{ visible.length }}</h4>
      <div ref="list">
        <div
          v-for="(entry, position) in visible"
          :key="entry.index"
          class="column-row"
          :class="{ 'fixed-column': entry.fixed }"
        >
          <button type="button" :aria-label="t('tableTools.hideColumn', { name: entry.label })" @click="toggle(entry.index)">
            <IconifyIconOffline :icon="Check" />
            <span>{{ entry.label }}</span>
          </button>
          <IconifyIconOffline v-if="entry.fixed" :icon="Lock" />
          <button
            v-else
            class="drag-handle"
            type="button"
            :title="t('tableTools.reorder')"
            :aria-label="entry.label + ' ' + t('tableTools.reorder')"
            @keydown.up.prevent="move(position, position - 1)"
            @keydown.down.prevent="move(position, position + 1)"
          >
            <DragIcon />
          </button>
        </div>
      </div>
      <template v-if="hidden.length">
        <h4>{{ t("tableTools.hidden") }} · {{ hidden.length }}</h4>
        <div v-for="entry in hidden" :key="entry.index" class="column-row hidden-column">
          <button type="button" :aria-label="t('tableTools.showColumn', { name: entry.label })" @click="toggle(entry.index)">
            <IconifyIconOffline :icon="EyeOff" />
            <span>{{ entry.label }}</span>
          </button>
        </div>
      </template>
    </div>
    <button
      class="show-all"
      type="button"
      @click="emit('change', columns.map(column => ({ ...column, hide: !hidden.length })))"
    >
      {{ t(hidden.length ? "tableTools.showAll" : "tableTools.hideAll") }}
    </button>
  </div>
</template>

<style scoped lang="scss">
.column-settings {
  color: var(--el-text-color-primary);
  font-size: var(--owl-text-base);
  header, .column-row, button { display: flex; align-items: center; }
  header { justify-content: space-between; padding: 12px 12px 4px 18px; }
  strong { font-size: var(--owl-text-md); }
  h4 {
    color: var(--el-text-color-secondary);
    font-size: var(--owl-text-sm);
    font-weight: 500;
    padding: 12px 10px 6px;
  }
  button {
    background: transparent;
    border: 0;
    color: inherit;
    gap: 10px;
    cursor: pointer;
    min-height: 34px;
    &:focus-visible { outline: 2px solid var(--owl-link); outline-offset: -2px; }
    &:hover:not(:disabled) { color: var(--owl-link); }
  }
  .column-scroll { padding: 0 8px 8px; max-height: min(52dvh, 440px); overflow: auto; }
  .column-row {
    padding: 0 10px;
    border-radius: var(--owl-radius-sm);
    &:hover { background: var(--owl-heading); }
    button:first-child { flex: 1; min-width: 0; }
    span { text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }
    :deep(svg) { flex: none; width: 16px; height: 16px; color: var(--owl-rail-text-muted); }
    .drag-handle { width: 28px; justify-content: center; margin-right: -6px; cursor: grab; }
    button:first-child :deep(svg) { color: var(--owl-link); }
    &.hidden-column, &.hidden-column button :deep(svg) { color: var(--el-text-color-secondary); }
  }
  .show-all {
    width: 100%;
    padding: 10px 18px;
    border-top: 1px solid var(--owl-line);
    justify-content: center;
    &:disabled { color: var(--el-text-color-secondary); cursor: default; }
  }
}
</style>

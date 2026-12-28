<script setup lang="ts">
import { useI18n } from "vue-i18n";
import Search from "@iconify-icons/ri/search-line";
import { emitter } from "../../../state/events";

defineProps<{ sidebar?: boolean }>();
const { t } = useI18n();
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
</script>

<template>
  <button
    type="button"
    :class="sidebar ? 'owl-menu-search' : 'workspace-search'"
    :aria-label="t('search.menuLabel')"
    :title="t('search.purePlaceholder') + ' (' + shortcut + ')'"
    @click="emitter.emit('owlOpenSearch')"
  >
    <IconifyIconOffline :icon="Search" />
    <span class="search-label">{{ t("search.menuLabel") }}</span>
    <kbd class="search-kbd">{{ shortcut }}</kbd>
  </button>
</template>

<style scoped>
.workspace-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: clamp(168px, 15vw, 240px);
  height: 34px;
  padding: 0 10px;
  font-size: var(--owl-text-sm);
  color: var(--el-text-color-secondary);
  border-radius: var(--owl-radius-md);
  background: var(--owl-surface);
  border: 1px solid var(--el-border-color);
  cursor: pointer;
}
.workspace-search:hover { color: var(--owl-link); }
@media (max-width: 1100px) {
  .workspace-search { width: 32px; padding: 0; justify-content: center; }
  .workspace-search :is(span, kbd) { display: none; }
}
.search-label {
  flex: 1;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.search-kbd {
  flex: none;
  padding: 1px 5px;
  border-radius: 4px;
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1.4;
  opacity: 0.72;
  border: 1px solid currentColor;
}
</style>

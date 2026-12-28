<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { transformI18n } from "../../../../../../src/app/plugins/i18n";
import {
  getParentPaths,
  findRouteByPath
} from "../../../../../../src/app/router/utils";
import { usePermissionStoreHook } from "../../../../../../src/app/router/menus";

defineProps<{ parentsOnly?: boolean }>();
const current = useRoute();
const menus = usePermissionStoreHook();
const parents = computed(() => {
  const tree = menus.wholeMenus;
  return getParentPaths(current.path, tree)
    .filter(path => path !== "/")
    .map(path => findRouteByPath(path, tree))
    .filter(
      item => item?.meta?.title && item.meta.title !== current.meta.title
    );
});
</script>

<template>
  <div v-if="parentsOnly && parents.length" class="owl-path">
    <span v-for="item in parents" :key="item.path">{{ transformI18n(item.meta.title) }}</span>
  </div>
  <div v-else-if="!parentsOnly" class="owl-breadcrumb">
    <el-breadcrumb v-if="parents.length" separator="/">
      <el-breadcrumb-item
        v-for="item in parents"
        :key="item.path"
        :to="item.redirect || item.path"
        >{{ transformI18n(item.meta.title) }}</el-breadcrumb-item
      >
    </el-breadcrumb>
    <span v-if="parents.length" class="owl-heading-sep">/</span>
    <h1>{{ transformI18n(current.meta.title ?? "") }}</h1>
  </div>
</template>

<style scoped>
.owl-path {
  display: flex;
  gap: 10px;
  margin-bottom: 8px;
  font-size: var(--owl-text-base);
  line-height: 20px;
  color: var(--el-text-color-secondary);
}
.owl-path span + span::before {
  content: "›";
  margin-right: 10px;
  color: var(--owl-rail-text-muted);
}
@media (max-width: 760px) {
  .owl-path { display: none; }
}
.owl-breadcrumb {
  height: 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  overflow: hidden;
}
h1 {
  color: var(--el-text-color-primary);
  font-size: 15px;
  line-height: 1.3;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.owl-heading-sep {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}
.el-breadcrumb {
  font-size: 13px;
  line-height: 18px;
}
.el-breadcrumb :deep(.el-breadcrumb__inner) {
  color: var(--el-text-color-secondary);
  font-weight: 400;
}
@media (max-width: 760px) {
  .owl-breadcrumb {
    padding: 0 12px;
  }
  h1 {
    font-size: 14px;
  }
  .el-breadcrumb,
  .owl-heading-sep {
    display: none;
  }
}
</style>

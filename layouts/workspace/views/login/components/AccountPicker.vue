<script setup lang="ts">
import type { AccountSummary } from "../../../../../core/storage/browserAccounts";
import Arrow from "@iconify-icons/ri/arrow-right-s-line";
import Add from "@iconify-icons/ri/add-line";

defineProps<{ accounts: AccountSummary[]; loading: boolean }>();
defineEmits<{ select: [account: AccountSummary]; add: [] }>();
</script>

<template>
  <div class="picker">
    <div class="choices">
      <button
        v-for="account in accounts"
        :key="account.key"
        type="button"
        :disabled="loading"
        @click="$emit('select', account)"
      >
        <el-avatar :size="38" :src="account.avatar">
          {{ (account.nickname || account.username).slice(0, 1).toUpperCase() }}
        </el-avatar>
        <span class="identity">
          <strong>{{ account.nickname || account.username }}</strong>
          <small>@{{ account.username }}</small>
        </span>
        <IconifyIconOffline :icon="Arrow" />
      </button>
    </div>
    <button type="button" class="add" :disabled="loading" @click="$emit('add')">
      <IconifyIconOffline :icon="Add" />添加账号
    </button>
  </div>
</template>

<style scoped>
.picker,
.choices {
  display: grid;
  gap: 14px;
  grid-template-columns: minmax(0, 1fr);
}
.choices {
  max-height: min(40vh, 320px);
  overflow-y: auto;
}
button {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 16px;
  font: inherit;
  color: var(--el-text-color-primary);
  text-align: left;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 12px;
  cursor: pointer;
  transition:
    background-color 0.18s,
    border-color 0.18s;
}
button:hover,
button:focus-visible {
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary);
  outline: none;
}
button:disabled {
  opacity: 0.65;
  cursor: wait;
}
.el-avatar {
  flex: none;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-8);
}
.identity {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.5;
}
strong {
  font-size: 15px;
  font-weight: 600;
}
small {
  display: block;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
button svg {
  flex: none;
  font-size: 19px;
  color: var(--el-color-primary);
}
.add {
  justify-content: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-color-primary);
  background: transparent;
  border-style: dashed;
}
</style>

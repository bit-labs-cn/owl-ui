<script setup lang="ts">
import Icon from "./Icon.vue";
import type { Page } from "./navigation";
defineProps<{ page: Page }>();
</script>

<template>
  <span class="ws-page-icon" :style="{ color: page.color }" aria-hidden="true">
    <component v-if="page.icon" :is="page.icon" />
    <Icon v-else :name="page.symbol || 'view'" />
  </span>
</template>

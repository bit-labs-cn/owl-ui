<script setup lang="ts">
import { computed, defineAsyncComponent, inject } from "vue";
import { extensionKey } from "../../../ui/slots/context";
import { selectExtensions } from "../../../ui/slots/extensions";
import type { ExtensionSlot } from "../../../core/subsystem/types";
import { hasPerms } from "../../../core/permissions";

const props = defineProps<{ name: ExtensionSlot }>();
const { items, policy } = inject(extensionKey)!;
const components = new Map<string, ReturnType<typeof defineAsyncComponent>>();
const entries = computed(() =>
  selectExtensions(items, props.name, policy, hasPerms).map(item => {
    if (!components.has(item.key))
      components.set(item.key, defineAsyncComponent(item.load));
    return { key: item.key, component: components.get(item.key) };
  })
);
</script>

<template>
  <component v-for="entry in entries" :key="entry.key" :is="entry.component" />
</template>

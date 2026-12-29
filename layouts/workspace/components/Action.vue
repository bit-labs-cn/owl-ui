<script setup lang="ts">
import type { OwlActionProps } from "../../../ui/contracts/layout";
import OwlButton from "./Button";

defineProps<OwlActionProps>();
</script>

<template>
  <OwlButton
    text
    class="owl-action"
    :intent="action"
    :class="[`is-${action}`, { destructive: action === 'delete' }]"
    :disabled="disabled"
    :aria-label="label"
    :title="label"
  >{{ label }}</OwlButton>
</template>

<script setup lang="ts">
import type { Palette } from "../../../state/industry";
defineProps<{ palette: Palette; dark: boolean }>();
</script>

<template>
  <svg
    class="sample"
    viewBox="0 0 158 86"
    aria-hidden="true"
    :style="{
      '--sample-accent': palette.accent,
      '--sample-bg': dark ? '#131821' : palette.canvas,
      '--sample-solid': palette.primary,
      '--sample-hover': dark
        ? 'color-mix(in srgb,' + palette.night + ' 15%,#191e29)'
        : palette.highlight,
      '--sample-link': dark ? palette.night : palette.link
    }"
  >
    <rect width="158" height="86" rx="8" fill="var(--sample-bg)" />
    <g fill="var(--el-bg-color)">
      <rect x="4" y="4" width="42" height="78" rx="5" />
      <rect x="50" y="4" width="104" height="14" rx="4" />
      <rect x="50" y="22" width="104" height="60" rx="5" />
    </g>
    <circle cx="14" cy="13" r="4" fill="var(--sample-accent)" />
    <rect
      x="21"
      y="11"
      width="15"
      height="4"
      rx="2"
      fill="var(--el-text-color-primary)"
    />
    <rect
      x="7"
      y="23"
      width="36"
      height="11"
      rx="3"
      fill="var(--sample-hover)"
    />
    <path
      d="M12 28.5h20M56 11h15"
      stroke="var(--sample-link)"
      stroke-width="3"
      stroke-linecap="round"
    />
    <rect
      x="124"
      y="28"
      width="24"
      height="9"
      rx="3"
      fill="var(--sample-solid)"
    />
    <path
      d="M130 32.5h12"
      stroke="white"
      stroke-width="1.6"
      stroke-linecap="round"
    />
    <rect
      x="56"
      y="28"
      width="42"
      height="9"
      rx="3"
      stroke="var(--el-border-color)"
      fill="none"
    />
    <rect
      x="56"
      y="43"
      width="92"
      height="8"
      rx="2"
      fill="var(--sample-hover)"
    />
    <g
      stroke="var(--el-text-color-secondary)"
      opacity=".35"
      stroke-width="3"
      stroke-linecap="round"
    >
      <path d="M12 42h24m-24 12h19m-19 12h22M80 11h12" />
      <path
        v-for="y in [57, 65, 73]"
        :key="y"
        :d="'M59 ' + y + 'h20m13 0h12m10 0h9'"
      />
    </g>
    <path
      d="M137 57h8m-8 8h8m-8 8h8"
      stroke="var(--sample-link)"
      stroke-width="2.5"
      stroke-linecap="round"
    />
    <circle cx="146" cy="11" r="3.6" fill="var(--sample-accent)" opacity=".6" />
  </svg>
</template>
<style scoped>
.sample {
  width: 49%;
  height: auto;
  aspect-ratio: 158 / 86;
  max-width: 154px;
  flex: none;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  box-shadow: 0 2px 5px #1726450a;
}
.sample :is(path, rect, circle) {
  transition:
    fill var(--owl-motion),
    stroke var(--owl-motion);
}
</style>

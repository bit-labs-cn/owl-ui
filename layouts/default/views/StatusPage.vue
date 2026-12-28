<script setup lang="ts">
import { useRouter } from "vue-router";
import Lock from "@iconify-icons/ri/lock-2-line";
import File from "@iconify-icons/ri/file-search-line";
import Apps from "@iconify-icons/ri/apps-2-line";
import Server from "@iconify-icons/ri/server-line";
import Skyline from "../shell/components/PageSkyline.vue";

const icons = { lock: Lock, file: File, apps: Apps, server: Server };
defineProps<{
  symbol: keyof typeof icons;
  title: string;
  description: string;
  code?: string;
  standalone?: boolean;
}>();
const router = useRouter();
</script>

<template>
  <main class="status-page" :class="{ standalone }">
    <section class="status-card owl-surface">
      <span class="status-icon"
        ><IconifyIconOffline :icon="icons[symbol]"
      /></span>
      <p v-if="code" class="code">{{ code }}</p>
      <h1>{{ title }}</h1>
      <p class="description">{{ description }}</p>
      <div class="status-actions">
        <slot
          ><OwlButton intent="home" type="primary" @click="router.push('/')"
            >返回首页</OwlButton
          ></slot
        >
      </div>
      <Skyline class="landscape" />
    </section>
  </main>
</template>

<style scoped>
.status-page {
  display: grid;
  place-items: center;
  min-height: calc(100dvh - 174px);
  padding: 20px;
  background: var(--owl-canvas);
}
.standalone {
  min-height: 100dvh;
}
.status-card {
  width: min(520px, 100%);
  padding: 44px 28px 0;
  overflow: hidden;
  text-align: center;
}
.status-icon {
  display: grid;
  place-items: center;
  margin: auto;
  width: 68px;
  height: 68px;
  background: var(--owl-highlight);
  color: var(--owl-link);
  border-radius: 22px;
  font-size: 32px;
}
.code {
  margin: 16px 0 -10px;
  letter-spacing: 0.15em;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}
h1 {
  margin-top: 20px;
  font-size: 24px;
  font-weight: 650;
  color: var(--el-text-color-primary);
}
.description {
  max-width: 360px;
  margin: 12px auto 26px;
  color: var(--el-text-color-secondary);
  line-height: 1.8;
}
.status-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
.status-actions :deep(.el-button) {
  height: 40px;
  min-width: 110px;
  margin: 0;
}
.landscape {
  width: 100%;
  height: auto;
  opacity: 0.3;
  margin: 24px auto -6px;
}
</style>

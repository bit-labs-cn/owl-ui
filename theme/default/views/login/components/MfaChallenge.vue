<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { defaultAvatar } from "../utils/static";
import ArrowLeft from "@iconify-icons/ri/arrow-left-line";
import Key from "@iconify-icons/ri/key-2-line";
import Phone from "@iconify-icons/ri/smartphone-line";

const props = defineProps<{
  brand: string;
  verify: (code: string) => Promise<void>;
}>();
defineEmits<{ back: [] }>();

const field = ref<HTMLInputElement>();
const recovery = ref(false);
const code = ref("");
const error = ref("");
const busy = ref(false);
const cursor = ref(0);
const complete = computed(() =>
  recovery.value
    ? /^[A-Z0-9]{8}$/.test(code.value.replace(/[ -]/g, ""))
    : /^\d{6}$/.test(code.value)
);

function focus() {
  field.value?.focus({ preventScroll: true });
}
onMounted(focus);

async function changeMode() {
  recovery.value = !recovery.value;
  code.value = "";
  error.value = "";
  cursor.value = 0;
  await nextTick();
  focus();
}

function input(event: Event) {
  const el = event.target as HTMLInputElement;
  const clean = (s: string) =>
    recovery.value
      ? s
          .toUpperCase()
          .replace(/[^A-Z0-9 -]/g, "")
          .slice(0, 12)
      : s.replace(/\D/g, "").slice(0, 6);
  const pos = clean(
    el.value.slice(0, el.selectionStart ?? el.value.length)
  ).length;
  code.value = clean(el.value);
  el.value = code.value;
  el.setSelectionRange(pos, pos);
  cursor.value = pos;
  error.value = "";
}

function moveCaret() {
  cursor.value = field.value?.selectionStart ?? 0;
}

async function submit() {
  if (busy.value) return;
  if (!complete.value) {
    error.value = recovery.value
      ? "请填写完整的 8 位恢复码"
      : "请填写完整的 6 位动态码";
    focus();
    return;
  }
  busy.value = true;
  try {
    await props.verify(code.value.trim());
  } catch (e: any) {
    const detail = e?.response?.data ?? e;
    error.value =
      detail?.code === "MFA_TICKET_EXPIRED"
        ? "验证已过期，请返回账号登录"
        : detail?.msg || "验证未完成，请稍后重试";
    code.value = "";
    cursor.value = 0;
  } finally {
    busy.value = false;
    await nextTick();
    focus();
  }
}
</script>

<template>
  <main class="verify-page">
    <section class="verify-layout" aria-labelledby="verify-heading">
      <div class="verify-brand">
        <component :is="defaultAvatar" aria-hidden="true" />
        {{ brand }}
      </div>
      <form class="verify-panel" @submit.prevent="submit">
        <svg class="verify-emblem" viewBox="0 0 124 82" aria-hidden="true">
          <defs>
            <linearGradient id="verify-blue" x1="0" y1="0" x2=".86" y2="1">
              <stop stop-color="#70bcff" />
              <stop offset="1" stop-color="#2854e9" />
            </linearGradient>
          </defs>
          <circle cx="62" cy="41" r="38" fill="#5185ff" opacity=".09" />
          <circle cx="62" cy="41" r="32" fill="#5185ff" opacity=".1" />
          <path
            d="M62 12C69 17 78 21 86 22V40Q86 59 62 70Q38 59 38 40V22Q51 20 62 12"
            fill="url(#verify-blue)"
            stroke="#fff"
            stroke-width="2"
          />
          <path
            d="M62 16V65Q82 56 82 40V25Q72 23 62 16"
            fill="#2147df"
            opacity=".18"
          />
          <path
            d="m52 40 7 7 14-15"
            fill="none"
            stroke="#fff"
            stroke-width="4.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M16 23v10m-5-5h10m83 19v8m-4-4h8"
            stroke="#74aaff"
            stroke-width="2.5"
            stroke-linecap="round"
          />
          <circle cx="100" cy="20" r="3" fill="#a6c9ff" />
          <circle cx="24" cy="59" r="2" fill="#6d9eff" />
        </svg>
        <h1 id="verify-heading">
          {{ recovery ? "使用恢复码" : "双因素验证" }}
        </h1>
        <p id="verify-help">
          {{
            recovery
              ? "输入启用双因素验证时保存的恢复码"
              : "请输入身份验证器中的 6 位动态码"
          }}
        </p>
        <div class="verify-field" :class="{ recovery, invalid: error }">
          <input
            ref="field"
            :value="code"
            :aria-label="recovery ? '恢复码' : '动态码'"
            aria-describedby="verify-help verify-error"
            :aria-invalid="!!error"
            :placeholder="recovery ? 'XXXX-XXXX' : ''"
            :inputmode="recovery ? 'text' : 'numeric'"
            :autocomplete="recovery ? 'off' : 'one-time-code'"
            :readonly="busy"
            spellcheck="false"
            @input="input"
            @keyup="moveCaret"
            @select="moveCaret"
          />
          <div v-if="!recovery" class="verify-digits" aria-hidden="true">
            <span
              v-for="n in 6"
              :key="n"
              :class="{ current: n === Math.min(cursor + 1, 6) }"
              @click="
                focus();
                field?.setSelectionRange(n - 1, n);
                moveCaret();
              "
              >{{ code[n - 1] }}</span
            >
          </div>
        </div>
        <div id="verify-error" role="alert">{{ error }}</div>
        <el-button
          class="verify-submit"
          type="primary"
          native-type="submit"
          :loading="busy"
          >验证并登录</el-button
        >
        <button
          type="button"
          class="verify-alt"
          :disabled="busy"
          @click="changeMode"
        >
          <IconifyIconOffline :icon="recovery ? Phone : Key" />
          {{ recovery ? "使用动态码验证" : "使用恢复码" }}
        </button>
      </form>
      <button
        type="button"
        class="verify-back"
        :disabled="busy"
        @click="$emit('back')"
      >
        <IconifyIconOffline :icon="ArrowLeft" />返回账号登录
      </button>
    </section>
  </main>
</template>

<style scoped>
.verify-page {
  --ink: #15233e;
  --muted: #596b84;
  --surface: #fff;
  --edge: #d6dfef;
  --accent: #295fe8;
  height: 100vh;
  height: 100dvh;
  overflow: auto;
  color: var(--ink);
  background:
    radial-gradient(ellipse at 0 0, #deeaff, transparent 54%),
    radial-gradient(ellipse at 100% 100%, #ddf2ff, transparent 56%), #f5f8ff;
  display: flex;
  font-family:
    -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Microsoft YaHei", sans-serif;
}
.verify-layout {
  width: min(100%, 476px);
  margin: auto;
  box-sizing: border-box;
  padding: 32px 16px;
  text-align: center;
}
.verify-brand,
.verify-alt,
.verify-back {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-inline: auto;
}
.verify-brand {
  font-size: 20px;
  font-weight: 650;
  line-height: 32px;
  margin-bottom: 24px;
}
.verify-brand svg {
  width: 32px;
  height: 32px;
}
.verify-panel {
  padding: 34px clamp(18px, 6vw, 42px) 26px;
  background: var(--surface);
  border: 1px solid #819dc525;
  border-radius: 22px;
  box-shadow:
    0 22px 60px -22px #284f9129,
    0 4px 14px #24498a06;
}
.verify-emblem {
  display: block;
  width: 116px;
  margin: 0 auto 15px;
}
.verify-panel h1 {
  font-size: 26px;
  line-height: 36px;
  font-weight: 650;
  margin: 0;
}
.verify-panel p {
  margin: 9px 0 26px;
  color: var(--muted);
  font-size: 14px;
  line-height: 22px;
}
.verify-field {
  position: relative;
  height: clamp(46px, 12vw, 56px);
}
.verify-field input,
.verify-digits span {
  background: var(--surface);
  border: 1px solid var(--edge);
  border-radius: 10px;
  color: var(--ink);
  font:
    600 24px/1 ui-monospace,
    monospace;
  text-align: center;
  outline: none;
}
.verify-field input {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  letter-spacing: 3px;
}
.verify-field input::placeholder {
  color: var(--muted);
  opacity: 0.65;
  font-weight: 400;
}
.verify-field:not(.recovery) input {
  position: absolute;
  inset: 0;
  opacity: 0;
}
.verify-digits {
  position: relative;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: clamp(5px, 1.8vw, 10px);
  height: 100%;
}
.verify-digits span {
  display: grid;
  place-items: center;
  cursor: text;
}
.verify-field:focus-within .current,
.recovery input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px #3775ff1a;
}
.verify-field:focus-within .current:empty::before {
  content: "";
  height: 22px;
  width: 2px;
  background: var(--accent);
}
.invalid .verify-digits span,
.invalid input {
  border-color: #e66565;
}
#verify-error {
  color: #ce3946;
  font-size: 13px;
  min-height: 28px;
  line-height: 28px;
}
.verify-panel .verify-submit {
  width: 100%;
  height: 46px;
  font-size: 16px;
  font-weight: 600;
  color: white;
  border: none;
  border-radius: 10px;
  background: linear-gradient(110deg, #3476f6, #2959e7);
  box-shadow: 0 5px 12px #245de82b;
}
.verify-panel .verify-submit:hover {
  filter: brightness(0.94);
}
.verify-alt,
.verify-back {
  border: 0;
  background: transparent;
  cursor: pointer;
  font-size: 14px;
  line-height: 24px;
  padding: 6px 10px;
}
.verify-alt {
  margin-top: 16px;
  color: var(--accent);
}
.verify-back {
  margin-top: 18px;
  color: var(--muted);
}
.verify-alt:hover,
.verify-back:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.verify-alt svg,
.verify-back svg {
  font-size: 17px;
}
:global(html.dark .verify-page) {
  --ink: #eff4ff;
  --muted: #b4c2d8;
  --surface: #19253b;
  --edge: #435474;
  --accent: #91b6ff;
  background:
    radial-gradient(ellipse at top left, #1f355b, transparent 60%), #0e182a;
}
@media (max-height: 630px) {
  .verify-layout {
    padding-block: 12px;
  }
  .verify-brand {
    margin-bottom: 14px;
  }
  .verify-panel {
    padding-block: 20px 14px;
  }
  .verify-back {
    margin-top: 10px;
  }
  .verify-emblem {
    width: 88px;
    margin-bottom: 8px;
  }
}
</style>

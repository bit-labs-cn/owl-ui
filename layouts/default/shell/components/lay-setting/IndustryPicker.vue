<script setup lang="ts">
import { computed, nextTick, ref, useId } from "vue";
import { useI18n } from "vue-i18n";
import { ElColorPickerPanel } from "element-plus";
import {
  colorPalette,
  industryPalettes,
  isIndustry,
  normalizeHex,
  type Industry,
  type ThemeChoice
} from "../../../state/industry";
import { useIndustryPreference } from "../../../state/industryPreference";
import { useColorMode } from "../../../state/colorMode";
import PalettePreview from "./PalettePreview.vue";

const { t, locale } = useI18n();
const { isDark } = useColorMode();
const { current, override, palette, select, canUndo, undo } =
  useIndustryPreference();
const id = useId();
const hovered = ref<Industry>();
const editing = ref(false);
const draft = ref("");
const pickerColor = ref(palette.value.accent);
const customButton = ref<HTMLButtonElement>();
const field = ref<HTMLInputElement>();
const invalid = computed(() => editing.value && !normalizeHex(draft.value));
const customColor = computed(() => normalizeHex(draft.value));
const sample = computed(() => {
  if (editing.value && customColor.value)
    return colorPalette(customColor.value);
  if (hovered.value && hovered.value !== current.value)
    return industryPalettes[hovered.value];
  return palette.value;
});
const previewing = computed(
  () => editing.value || sample.value !== palette.value
);
function label(key: Industry) {
  return locale.value.startsWith("zh")
    ? industryPalettes[key].name
    : t("panel.colors." + key);
}
const colorName = computed(() => {
  const choice = hovered.value ?? current.value;
  return editing.value || !isIndustry(choice)
    ? t("panel.custom")
    : label(choice);
});
const status = computed(() => {
  if (previewing.value) return t("panel.preview");
  if (!override.value) return t("panel.projectDefault");
  return t("panel.applied");
});

function save(choice?: ThemeChoice) {
  hovered.value = undefined;
  select(choice);
  closeEditor();
}

function editColor() {
  hovered.value = undefined;
  pickerColor.value = palette.value.accent;
  draft.value = pickerColor.value;
  editing.value = true;
  nextTick(() => field.value?.select());
}

function closeEditor() {
  if (!editing.value) return;
  editing.value = false;
  nextTick(() => customButton.value?.focus({ preventScroll: true }));
}

function typeColor(event: Event) {
  draft.value = (event.target as HTMLInputElement).value;
  if (customColor.value) pickerColor.value = customColor.value;
}

function updateDraft(value?: string | null) {
  const hex = normalizeHex(value);
  if (hex && hex !== pickerColor.value) {
    draft.value = hex;
    pickerColor.value = hex;
  }
}
</script>

<template>
  <section class="industry-picker">
    <div class="picker-title">
      <h3 :id="id">{{ t("panel.industry") }}</h3>
      <button
        type="button"
        class="link"
        v-if="override && !editing"
        @click="save()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 5v6h6M4 11a8 8 0 1 1 2 7" />
        </svg>
        {{ t("panel.resetColors") }}
      </button>
    </div>

    <div class="preview">
      <PalettePreview :palette="sample" :dark="isDark" />
      <div class="preview-info">
        <strong>{{ colorName }}</strong>
        <code>{{ sample.accent }}</code>
        <span class="status" role="status"
          >{{ status }}<span class="sr-only"> {{ colorName }}</span></span
        >
      </div>
      <button
        v-if="canUndo && !editing"
        class="link undo"
        type="button"
        @click="undo"
      >
        {{ t("panel.undo") }}
      </button>
    </div>

    <div class="palette-row" v-show="!editing">
      <div
        class="colors"
        role="radiogroup"
        :aria-labelledby="id"
        @mouseleave="hovered = undefined"
      >
        <label
          v-for="(item, key) in industryPalettes"
          :key="key"
          :title="label(key)"
          :style="{ '--swatch': item.accent }"
          @mouseenter="hovered = key"
          @mouseleave="hovered = undefined"
        >
          <input
            type="radio"
            :name="id"
            :value="key"
            :checked="current === key"
            :aria-label="label(key)"
            @change="save(key)"
            @keydown="hovered = undefined"
          />
          <span class="swatch">
            <svg v-if="current === key" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
          </span>
        </label>
      </div>
      <button
        type="button"
        ref="customButton"
        class="custom-button"
        :class="{ selected: !isIndustry(current) }"
        @click="editColor"
      >
        {{ t("panel.custom") }}
      </button>
    </div>

    <form
      v-if="editing"
      class="custom-editor"
      @submit.prevent="customColor && save(customColor)"
      @keydown.esc.stop.prevent="closeEditor"
    >
      <ElColorPickerPanel
        :border="false"
        color-format="hex"
        :model-value="pickerColor"
        @update:model-value="updateDraft"
      />
      <div class="color-entry">
        <label class="hex-field" :class="{ invalid: invalid }">
          <span :style="{ background: sample.accent }" />
          <input
            :value="draft"
            @input="typeColor"
            ref="field"
            autocomplete="off"
            spellcheck="false"
            :aria-label="t('panel.hex')"
            :aria-invalid="invalid"
            :aria-describedby="id + '-hint'"
          />
        </label>
        <OwlButton intent="cancel" text @click="closeEditor">{{ t("panel.cancel") }}</OwlButton>
        <OwlButton intent="apply" type="primary" native-type="submit" :disabled="invalid">{{
          t("panel.apply")
        }}</OwlButton>
      </div>
      <small :id="id + '-hint'" :class="{ error: invalid }">{{
        invalid ? t("panel.invalidColor") : t("panel.contrastHint")
      }}</small>
    </form>
  </section>
</template>

<style scoped>
.industry-picker {
  min-width: 0;
}
.picker-title,
.palette-row,
.colors,
.link,
.preview,
.color-entry,
.hex-field {
  display: flex;
  align-items: center;
}
.picker-title,
.colors {
  justify-content: space-between;
}
h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
button {
  cursor: pointer;
}
button:focus-visible,
.colors label:has(:focus-visible) {
  outline: 2px solid var(--owl-link);
  outline-offset: 2px;
  border-radius: 6px;
}
.link {
  gap: 5px;
  font-size: 13px;
  color: var(--owl-link);
  background: transparent;
  border: 0;
  padding: 0;
}
.link:hover {
  text-decoration: underline;
}
.link svg,
.swatch svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.preview {
  position: relative;
  gap: 16px;
  padding: 12px;
  margin: 12px 0 10px;
  background: color-mix(in srgb, var(--owl-heading) 60%, var(--owl-surface));
  border-radius: 12px;
  border: 1px solid var(--owl-line);
}
.preview-info {
  display: grid;
  gap: 2px;
  line-height: 1.45;
}
.preview-info strong {
  font-size: 15px;
  font-weight: 600;
}
.preview-info code {
  font:
    12px/1.65 ui-monospace,
    Consolas,
    monospace;
  color: var(--el-text-color-secondary);
}
.status {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.undo {
  position: absolute;
  right: 12px;
  top: 13px;
}
.palette-row {
  gap: 12px;
}
.colors {
  flex: 1;
  min-width: 0;
}
.colors label {
  position: relative;
  display: grid;
  place-items: center;
  width: 32px;
  height: 36px;
  cursor: pointer;
}
.colors input {
  position: absolute;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
  margin: 0;
}
.swatch {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--swatch);
  color: white;
  border-radius: 50%;
  transition: transform var(--owl-motion);
}
.swatch svg {
  stroke-width: 3;
}
.colors label:hover .swatch {
  transform: scale(1.1);
}
input:checked + .swatch {
  box-shadow:
    0 0 0 2px var(--el-bg-color),
    0 0 0 4px var(--swatch);
}
.custom-button {
  flex: none;
  padding: 6px 11px;
  border-radius: 8px;
  font-size: 13px;
  background: transparent;
  border: 1px solid var(--el-border-color);
  color: var(--el-text-color-regular);
}
.custom-button:hover,
.custom-button.selected {
  color: var(--owl-link);
  border-color: var(--owl-link);
  background: var(--owl-highlight);
}
.custom-editor {
  margin-top: 14px;
}
.custom-editor :deep(.el-color-picker-panel) {
  padding: 0;
  width: 100%;
  background: transparent;
}
.custom-editor :deep(.el-color-picker-panel__footer) {
  display: none;
}
.custom-editor :deep(.el-color-svpanel) {
  width: calc(100% - 24px);
  height: 148px;
  border-radius: 8px;
}
.custom-editor :deep(.el-color-hue-slider) {
  height: 148px;
  border-radius: 6px;
}
.color-entry {
  gap: 8px;
  margin: 12px 0 6px;
}
.color-entry .el-button {
  margin: 0;
}
.hex-field {
  min-width: 0;
  flex: 1;
  height: 36px;
  gap: 8px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color);
}
.hex-field:focus-within {
  border-color: var(--owl-link);
}
.hex-field.invalid {
  border-color: var(--el-color-danger);
}
.hex-field span {
  flex: none;
  width: 18px;
  height: 18px;
  border: 1px solid var(--owl-line);
  border-radius: 5px;
}
.hex-field input {
  min-width: 0;
  width: 100%;
  background: none;
  outline: none;
  color: var(--el-text-color-primary);
  font:
    14px ui-monospace,
    Consolas,
    monospace;
}
small {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.error {
  color: var(--el-color-danger);
}
@media (max-width: 360px) {
  .undo {
    top: 8px;
    right: 8px;
  }
  .preview {
    padding: 10px;
    gap: 10px;
  }
  .palette-row {
    gap: 8px;
  }
  .swatch {
    width: 20px;
    height: 20px;
  }
  .custom-button {
    padding-inline: 7px;
  }
  .preview-info strong {
    font-size: 14px;
  }
  .color-entry .el-button {
    padding-inline: 9px;
  }
}
</style>

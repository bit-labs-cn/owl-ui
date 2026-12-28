<script setup lang="ts">
import {
  type EventType,
  type ButtonProps,
  type DialogOptions,
  useDialog
} from "../../../ui/dialog/service";
import { shallowReactive } from "vue";
import { isFunction } from "@pureadmin/utils";
import Fullscreen from "@iconify-icons/ri/fullscreen-fill";
import ExitFullscreen from "@iconify-icons/ri/fullscreen-exit-fill";

defineOptions({
  name: "OwlDialogHost"
});

const dialogService = useDialog();
const expanded = shallowReactive(new WeakSet<DialogOptions>());

function toggleFullscreen(options: DialogOptions, index: number) {
  const fullscreen = !expanded.has(options);
  if (fullscreen) expanded.add(options);
  else expanded.delete(options);
  eventsCallBack("fullscreenCallBack", { ...options, fullscreen }, index);
}

function footerButtons(options: DialogOptions): ButtonProps[] {
  if (options.footerButtons?.length) return options.footerButtons;

  return [
    {
      label: "取消",
      intent: "cancel",
      btnClick: () => dialogService.cancel(options)
    },
    {
      label: "确定",
      intent: "confirm",
      type: "primary",
      popconfirm: options.popconfirm,
      btnClick: () => dialogService.confirm(options)
    }
  ];
}

function eventsCallBack(
  event: EventType,
  options: DialogOptions,
  index: number
) {
  if (options?.[event] && isFunction(options?.[event])) {
    return options?.[event]({ options, index });
  }
}

function handleClose(
  options: DialogOptions,
  index: number,
  args = { command: "close" }
) {
  expanded.delete(options);
  dialogService.close(options, index, args);
  eventsCallBack("close", options, index);
}
</script>

<template>
  <el-dialog
    v-for="(options, index) in dialogService.dialogs.value"
    :key="dialogService.keyOf(options)"
    v-bind="options"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    v-model="options.visible"
    class="pure-dialog"
    :align-center="options?.alignCenter !== false"
    :fullscreen="options.fullscreen || expanded.has(options)"
    @closed="handleClose(options, index)"
    @opened="eventsCallBack('open', options, index)"
    @openAutoFocus="eventsCallBack('openAutoFocus', options, index)"
    @closeAutoFocus="eventsCallBack('closeAutoFocus', options, index)"
  >
    <!-- header -->
    <template
      v-if="options?.fullscreenIcon || options?.headerRenderer"
      #header="{ close, titleId, titleClass }"
    >
      <div
        v-if="options?.fullscreenIcon"
        class="flex items-center justify-between"
      >
        <span :id="titleId" :class="titleClass">{{ options?.title }}</span>
        <button
          v-if="!options?.fullscreen"
          type="button"
          :aria-label="expanded.has(options) ? '退出全屏' : '全屏'"
          :aria-pressed="expanded.has(options)"
          class="el-icon el-dialog__close pure-dialog-fullscreen cursor-pointer"
          @click="toggleFullscreen(options, index)"
        >
          <IconifyIconOffline
            class="pure-dialog-svg"
            :icon="expanded.has(options) ? ExitFullscreen : Fullscreen"
          />
        </button>
      </div>
      <component
        :is="options?.headerRenderer({ close, titleId, titleClass })"
        v-else
      />
    </template>
    <component
      v-bind="options?.props"
      :is="options.contentRenderer({ options, index })"
      @close="args => handleClose(options, index, args)"
    />
    <!-- footer -->
    <template v-if="!options?.hideFooter" #footer>
      <template v-if="options?.footerRenderer">
        <component :is="options?.footerRenderer({ options, index })" />
      </template>
      <span v-else class="owl-dialog-actions">
        <template v-for="(btn, key) in footerButtons(options)" :key="key">
          <el-popconfirm
            v-if="btn.popconfirm"
            v-bind="btn.popconfirm"
            @confirm="
              btn.btnClick({
                dialog: { options, index },
                button: { btn, index: key }
              })
            "
          >
            <template #reference>
              <OwlButton v-bind="btn">{{ btn?.label }}</OwlButton>
            </template>
          </el-popconfirm>
          <OwlButton
            v-else
            v-bind="btn"
            :loading="key === 1 && dialogService.isSubmitting(options)"
            @click="
              btn.btnClick({
                dialog: { options, index },
                button: { btn, index: key }
              })
            "
          >
            {{ !options.footerButtons?.length && key === 1 && dialogService.isSubmitting(options) ? "提交中…" : btn?.label }}
          </OwlButton>
        </template>
      </span>
    </template>
  </el-dialog>
</template>

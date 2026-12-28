<script setup lang="ts">
import { useDialog } from "@bit-labs.cn/owl-ui/ui";

const service = useDialog();
const { dialogs } = service;
</script>

<template>
  <el-dialog
    v-for="(item, index) in dialogs"
    :key="index"
    :model-value="item.visible"
    :title="item.title"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    append-to-body
    width="min(520px, 94vw)"
    @close="service.close(item, index)"
  >
    <component :is="item.contentRenderer({ options: item, index })" />
    <template #footer>
      <OwlButton @click="service.close(item, index)">取消</OwlButton>
      <OwlButton @click="service.confirm(item)">确定</OwlButton>
    </template>
  </el-dialog>
</template>
<style>
.el-dialog {
  border-radius: 0;
  border-top: 6px solid #007565;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}
.el-dialog__body {
  overflow: auto;
}
</style>

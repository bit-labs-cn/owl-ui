<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";

const props = defineProps<{ imgSrc: string }>();
const emit = defineEmits<{ cropper: [payload: { base64: string }] }>();
const picture = ref<HTMLImageElement>();
const picker = ref<HTMLInputElement>();
const preview = ref("");
let instance: Cropper;
let tempURL = "";

function update() {
  const canvas = instance?.getCroppedCanvas({ width: 320, height: 320 });
  if (!canvas) return;
  preview.value = canvas.toDataURL("image/png");
  emit("cropper", { base64: preview.value });
}
function pick() {
  const file = picker.value?.files?.[0];
  if (!file || !file.type.startsWith("image/")) return;
  if (tempURL) URL.revokeObjectURL(tempURL);
  tempURL = URL.createObjectURL(file);
  instance.replace(tempURL);
}
onMounted(() => {
  instance = new Cropper(picture.value!, {
    viewMode: 1,
    aspectRatio: 1,
    dragMode: "move",
    autoCropArea: 0.9,
    ready: update,
    cropend: update,
    zoom: () => requestAnimationFrame(update)
  });
});
watch(
  () => props.imgSrc,
  src => instance.replace(src)
);
onBeforeUnmount(() => {
  instance?.destroy();
  if (tempURL) URL.revokeObjectURL(tempURL);
});
</script>

<template>
  <div class="ws-crop">
    <div class="canvas"><img ref="picture" :src="imgSrc" alt="裁剪区域" /></div>
    <div class="actions">
      <img v-if="preview" :src="preview" alt="头像预览" />
      <input
        ref="picker"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        @change="pick"
      />
      <OwlButton intent="upload" @click="picker?.click()">选择图片</OwlButton>
      <el-button
        @click="
          instance.rotate(90);
          update();
        "
        >旋转</el-button
      >
      <el-button
        @click="
          instance.reset();
          update();
        "
        >重置</el-button
      >
    </div>
  </div>
</template>
<style scoped>
.canvas {
  height: min(48dvh, 360px);
  overflow: hidden;
}
.canvas img {
  display: block;
  max-width: 100%;
}
.actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}
.actions img {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  margin-right: auto;
}
.actions .el-button {
  margin: 0;
}
</style>

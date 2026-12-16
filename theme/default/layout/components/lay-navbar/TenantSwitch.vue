<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { useUserStoreHook } from "@bit-labs.cn/owl-ui/store/modules/user";
import { getTopMenu, initRouter } from "@bit-labs.cn/owl-ui/router/utils";
import { message } from "@bit-labs.cn/owl-ui/utils/message";
import OfficeBuilding from "@iconify-icons/ep/office-building";
import Check from "@iconify-icons/ep/check";

const PLATFORM_COMMAND = "__platform__";

const router = useRouter();
const userStore = useUserStoreHook();
const { tenants, currentTenantId, isSuperAdmin } = storeToRefs(userStore);

const isPlatformMode = computed(
  () => !currentTenantId.value || currentTenantId.value === "0"
);

const currentTenant = computed(() =>
  isPlatformMode.value
    ? undefined
    : (tenants.value ?? []).find(t => t.code === currentTenantId.value)
);

onMounted(() => {
  if (!tenants.value?.length || !currentTenantId.value) {
    void userStore.fetchMyTenants();
  }
});

async function onSelectTenant(command: string) {
  const targetCode = command === PLATFORM_COMMAND ? "" : command;
  if (command === PLATFORM_COMMAND) {
    if (isPlatformMode.value) return;
  } else if (!targetCode || targetCode === currentTenantId.value) {
    return;
  }
  const ok = await userStore.switchTenant(targetCode);
  if (!ok) {
    message("切换租户失败", { type: "error" });
    return;
  }
  await initRouter();
  const topMenu = getTopMenu(true);
  if (topMenu?.path) {
    await router.replace(topMenu.path);
  }
  if (command === PLATFORM_COMMAND) {
    message("已返回平台全局模式", { type: "success" });
    return;
  }
  const target = (tenants.value ?? []).find(t => t.code === targetCode);
  message(`已切换到租户：${target?.name ?? targetCode}`, { type: "success" });
}
</script>

<template>
  <el-dropdown
    v-if="isSuperAdmin || (tenants && tenants.length > 1)"
    trigger="click"
    @command="onSelectTenant"
  >
    <button type="button" class="tenant-switch select-none" title="切换租户">
      <IconifyIconOffline :icon="OfficeBuilding" />
      <span>{{
        currentTenant?.name ?? (isSuperAdmin ? "平台全局（切换租户）" : "切换租户")
      }}</span>
      <el-tag
        v-if="currentTenant?.isDelegated"
        size="small"
        type="primary"
        effect="plain"
      >
        授权超管
      </el-tag>
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item v-if="isSuperAdmin" :command="PLATFORM_COMMAND">
          <span class="tenant-option">
            <IconifyIconOffline
              v-if="isPlatformMode"
              :icon="Check"
              class="tenant-check"
            />
            <span>平台全局（不隶属租户）</span>
          </span>
        </el-dropdown-item>
        <el-dropdown-item
          v-if="isSuperAdmin && (!tenants || tenants.length === 0)"
          disabled
          divided
        >
          暂无可切入租户
        </el-dropdown-item>
        <el-dropdown-item
          v-for="(item, idx) in tenants"
          :key="item.code"
          :command="item.code"
          :divided="isSuperAdmin && idx === 0"
        >
          <span class="tenant-option">
            <IconifyIconOffline
              v-if="item.code === currentTenantId"
              :icon="Check"
              class="tenant-check"
            />
            <span>{{ item.name }}</span>
            <el-tag
              v-if="item.isDelegated"
              size="small"
              type="primary"
              effect="light"
            >
              授权超管
            </el-tag>
          </span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
  <span
    v-else-if="currentTenant"
    class="tenant-switch tenant-switch--readonly select-none"
    title="当前租户"
  >
    <IconifyIconOffline :icon="OfficeBuilding" />
    <span>{{ currentTenant.name }}</span>
    <el-tag
      v-if="currentTenant.isDelegated"
      size="small"
      type="primary"
      effect="plain"
    >
      授权超管
    </el-tag>
  </span>
</template>

<style scoped>
.tenant-switch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  margin-right: 4px;
  padding: 0 10px 0 8px;
  font-size: 13px;
  line-height: 1;
  color: var(--el-text-color-regular);
  cursor: pointer;
  background: var(--el-fill-color-light);
  border: 0;
  border-radius: 14px;
}

.tenant-switch:hover {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.tenant-switch--readonly {
  cursor: default;
}

.tenant-switch--readonly:hover {
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-light);
}

.tenant-switch :deep(svg) {
  width: 14px;
  height: 14px;
}

.tenant-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tenant-check {
  color: var(--el-color-primary);
}
</style>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { useUserStoreHook } from "../../../../../core/auth/session";
import { getTopMenu, initRouter } from "../../../../../src/app/router/utils";
import { message } from "../../../../../ui/feedback/message";
import OfficeBuilding from "@iconify-icons/ep/office-building";
import Check from "@iconify-icons/ep/check";
import ArrowDown from "@iconify-icons/ep/arrow-down";

const PLATFORM_COMMAND = "__platform__";

const { t } = useI18n();
const router = useRouter();
const userStore = useUserStoreHook();
const { currentTenantId, isSuperAdmin } = storeToRefs(userStore);
const tenants = computed(() => userStore.tenants ?? []);

const isPlatformMode = computed(
  () => !currentTenantId.value || currentTenantId.value === "0"
);

const currentTenant = computed(() =>
  isPlatformMode.value
    ? undefined
    : tenants.value.find(item => item.code === currentTenantId.value)
);

const canSwitch = computed(
  () => isSuperAdmin.value || tenants.value.length > 1
);
const tenantName = computed(
  () =>
    currentTenant.value?.name ||
    (isSuperAdmin.value && isPlatformMode.value
      ? t("tenantMenu.platform")
      : t("tenantMenu.switch"))
);
const triggerLabel = computed(() => {
  const action = canSwitch.value
    ? t("tenantMenu.switch")
    : t("tenantMenu.current");
  if (action === tenantName.value) return action;
  const role = currentTenant.value?.isDelegated
    ? t("tenantMenu.delegated")
    : "";
  return [action, tenantName.value, role].filter(Boolean).join(" · ");
});

onMounted(() => {
  if (!tenants.value.length || !currentTenantId.value) {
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
    message(t("tenantMenu.failed"), { type: "error" });
    return;
  }
  await initRouter();
  const topMenu = getTopMenu(true);
  if (topMenu?.path) {
    await router.replace(topMenu.path);
  }
  if (command === PLATFORM_COMMAND) {
    message(t("tenantMenu.returned"), { type: "success" });
    return;
  }
  const target = tenants.value.find(item => item.code === targetCode);
  message(
    t("tenantMenu.switched", { name: target?.name || tenantName.value }),
    { type: "success" }
  );
}
</script>

<template>
  <el-dropdown
    v-if="canSwitch"
    trigger="click"
    placement="bottom-end"
    :show-arrow="false"
    :popper-style="{ padding: '5px', borderRadius: '12px' }"
    max-height="min(380px, 60vh)"
    @command="onSelectTenant"
  >
    <button
      type="button"
      class="tenant-switch select-none"
      :title="triggerLabel"
      :aria-label="triggerLabel"
    >
      <IconifyIconOffline :icon="OfficeBuilding" class="tenant-icon" />
      <span class="tenant-name">{{ tenantName }}</span>
      <el-tag v-if="currentTenant?.isDelegated" size="small" effect="plain">
        {{ t("tenantMenu.delegated") }}
      </el-tag>
      <IconifyIconOffline :icon="ArrowDown" class="tenant-arrow" />
    </button>
    <template #dropdown>
      <el-dropdown-menu class="tenant-menu">
        <el-dropdown-item v-if="isSuperAdmin" :command="PLATFORM_COMMAND">
          <span class="tenant-option">
            <span>{{ t("tenantMenu.platform") }}</span>
            <IconifyIconOffline
              v-if="isPlatformMode"
              :icon="Check"
              class="tenant-check"
            />
          </span>
        </el-dropdown-item>
        <el-dropdown-item
          v-if="isSuperAdmin && !tenants.length"
          disabled
          divided
        >
          {{ t("tenantMenu.empty") }}
        </el-dropdown-item>
        <el-dropdown-item
          v-for="(item, idx) in tenants"
          :key="item.code"
          :command="item.code"
          :divided="isSuperAdmin && idx === 0"
        >
          <span class="tenant-option">
            <span>{{ item.name }}</span>
            <el-tag v-if="item.isDelegated" size="small">
              {{ t("tenantMenu.delegated") }}
            </el-tag>
            <IconifyIconOffline
              v-if="item.code === currentTenantId"
              :icon="Check"
              class="tenant-check"
            />
          </span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
  <span
    v-else-if="currentTenant"
    class="tenant-switch tenant-switch--readonly select-none"
    :title="triggerLabel"
    :aria-label="triggerLabel"
  >
    <IconifyIconOffline :icon="OfficeBuilding" class="tenant-icon" />
    <span class="tenant-name">{{ tenantName }}</span>
    <el-tag v-if="currentTenant.isDelegated" size="small" effect="plain">
      {{ t("tenantMenu.delegated") }}
    </el-tag>
  </span>
</template>

<style scoped lang="scss">
.tenant-switch {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 7px;
  height: 30px;
  padding-inline: 9px;
  border: 0;
  border-radius: 7px;
  background: color-mix(in srgb, var(--owl-heading) 68%, transparent);
  color: var(--el-text-color-regular);
  font-size: var(--owl-text-base);
  font-weight: 400;
  line-height: 1.4;
  white-space: nowrap;
  transition: background-color var(--owl-motion);
  .tenant-name {
    max-width: min(14vw, 184px);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tenant-icon {
    width: 16px;
    height: 16px;
    color: var(--owl-link);
  }
  .tenant-arrow {
    width: 12px;
    height: 12px;
  }
}
button.tenant-switch {
  cursor: pointer;
  &:hover,
  &[aria-expanded="true"] {
    color: var(--owl-link);
    background: var(--owl-highlight);
  }
  &:focus-visible {
    outline: 2px solid var(--owl-link);
    outline-offset: 1px;
  }
}
.tenant-menu {
  min-width: 188px;
  max-width: min(350px, calc(100vw - 40px));
  :deep(.el-dropdown-menu__item) {
    padding: 6px 12px;
    border-radius: 8px;
  }
  :deep(.el-dropdown-menu__item:has(.tenant-check)) {
    color: var(--owl-link);
    background: var(--owl-highlight);
  }
}
.tenant-option {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 9px;
  line-height: 1.5;
  padding-block: 4px;
  white-space: normal;
  overflow-wrap: anywhere;
  .el-tag,
  .tenant-check {
    flex: none;
  }
  .tenant-check {
    margin-left: auto;
    color: var(--owl-link);
  }
}
@media (max-width: 960px) {
  .tenant-switch .el-tag {
    display: none;
  }
}
@media (max-width: 760px) {
  .tenant-switch {
    width: 32px;
    height: 32px;
    padding: 0;
    justify-content: center;
    .tenant-name,
    .tenant-arrow {
      display: none;
    }
    .tenant-icon {
      width: 18px;
      height: 18px;
    }
  }
}
</style>

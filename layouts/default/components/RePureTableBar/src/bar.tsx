import { useI18n } from "vue-i18n";
import ColumnSettings from "./ColumnSettings.vue";
import Breadcrumb from "../../../shell/components/lay-sidebar/components/SidebarBreadCrumb.vue";
import {
  type PropType,
  type VNode,
  ref,
  computed,
  defineComponent
} from "vue";
import { delay, cloneDeep } from "@pureadmin/utils";

import Fullscreen from "@iconify-icons/ri/fullscreen-fill";
import ExitFullscreen from "@iconify-icons/ri/fullscreen-exit-fill";
import ExpandIcon from "../../../../../assets/table-bar/hierarchy.svg?component";
import RefreshIcon from "../../../../../assets/table-bar/refresh.svg?component";
import ColumnsIcon from "../../../../../assets/table-bar/columns.svg?component";
import DensityIcon from "../../../../../assets/table-bar/density.svg?component";

const props = {
  /** 业务标题与卡片内的 #title 分类栏各自独立。 */
  title: String,
  description: String,
  total: Number,
  loading: Boolean,
  /** 对于树形表格，如果想启用展开和折叠功能，传入当前表格的ref即可 */
  tableRef: {
    type: Object as PropType<any>
  },
  /** 需要展示的列 */
  columns: {
    type: Array as PropType<TableColumnList>,
    default: () => []
  },
  isExpandAll: {
    type: Boolean,
    default: true
  },
  tableKey: {
    type: [String, Number] as PropType<string | number>,
    default: "0"
  }
};

export default defineComponent({
  name: "OwlTableBar",
  inheritAttrs: false,
  props,
  emits: ["refresh", "fullscreen"],
  setup(props, { emit, slots, attrs }) {
    const { t } = useI18n();
    const isFullscreen = ref(false);
    const actions = () =>
      (slots.actions || slots.buttons) && (
        <div class="owl-table-actions">
          {slots.actions ? slots.actions() : slots.buttons()}
        </div>
      );
    const size = ref("large");
    const refreshing = ref(false);
    const isExpandAll = ref(props.isExpandAll);
    const dynamicColumns = ref(cloneDeep(props?.columns));

    const getDropdownItemStyle = computed(() => {
      return s => {
        return {
          background: s === size.value ? "var(--owl-solid)" : "",
          color: s === size.value ? "#fff" : "var(--el-text-color-primary)"
        };
      };
    });

    function onReFresh() {
      if (props.loading || refreshing.value) return;
      refreshing.value = true;
      emit("refresh");
      delay(300).then(() => (refreshing.value = false));
    }

    // Element Plus 暴露的是表格实例，行数据通过 Vue 的公开属性读取。
    const tableRows = computed(() => props.tableRef?.$props?.data ?? []);
    const hasTreeRows = computed(() =>
      tableRows.value.some(row => row.children?.length)
    );

    function onExpand() {
      isExpandAll.value = !isExpandAll.value;
      toggleRowExpansionAll(tableRows.value, isExpandAll.value);
    }

    function onFullscreen() {
      isFullscreen.value = !isFullscreen.value;
      emit("fullscreen", isFullscreen.value);
    }

    function toggleRowExpansionAll(data, isExpansion) {
      data.forEach(item => {
        if (!item.children?.length) return;
        props.tableRef.toggleRowExpansion(item, isExpansion);
        toggleRowExpansionAll(item.children, isExpansion);
      });
    }

    const dropdown = {
      dropdown: () => (
        <el-dropdown-menu class="translation">
          <el-dropdown-item
            style={getDropdownItemStyle.value("large")}
            onClick={() => (size.value = "large")}
          >
            {t("tableTools.large")}
          </el-dropdown-item>
          <el-dropdown-item
            style={getDropdownItemStyle.value("default")}
            onClick={() => (size.value = "default")}
          >
            {t("tableTools.medium")}
          </el-dropdown-item>
          <el-dropdown-item
            style={getDropdownItemStyle.value("small")}
            onClick={() => (size.value = "small")}
          >
            {t("tableTools.small")}
          </el-dropdown-item>
        </el-dropdown-menu>
      )
    };

    function tool(
      label: string,
      icon: VNode,
      click?: () => void,
      pressed?: boolean
    ) {
      return (
        <button
          type="button"
          class="owl-tool"
          aria-label={label}
          aria-pressed={pressed}
          v-tippy={{
            content: label,
            delay: [300, 0],
            duration: 120,
            hideOnClick: true
          }}
          onClick={click}
        >
          {icon}
        </button>
      );
    }

    const reference = {
      reference: () => tool(t("tableTools.columns"), <ColumnsIcon />)
    };

    const hasHeading = () =>
      Boolean(slots.aside || (props.title &&
        (slots.filters || props.description || props.total != null)));

    const panel = () => (
      <div
        {...attrs}
        aria-busy={props.loading}
        class={[
          "owl-table-panel",
          !hasHeading() && (isFullscreen.value
            ? ["!w-full", "!h-full", "z-[2002]", "fixed", "inset-0"]
            : "mt-2")
        ]}
      >
        <div class="owl-table-tools">
          {slots.title ? slots.title() : !hasHeading() && props.title !== "" && (
            <h2 class="truncate">{props.title ?? "列表"}</h2>
          )}
          {slots.filters && (
            <div class="owl-table-filters">{slots.filters()}</div>
          )}
          <div class="owl-table-utilities">
            {hasTreeRows.value &&
              tool(
                t(
                  isExpandAll.value
                    ? "tableTools.collapse"
                    : "tableTools.expand"
                ),
                <ExpandIcon
                  style={{
                    transform: isExpandAll.value ? "none" : "rotate(-90deg)"
                  }}
                />,
                onExpand
              )}
            {tool(
              t("tableTools.refresh"),
              <RefreshIcon class={{ "animate-spin": props.loading || refreshing.value }} />,
              onReFresh
            )}
            <el-dropdown v-slots={dropdown} trigger="click">
              {tool(t("tableTools.density"), <DensityIcon />)}
            </el-dropdown>
            {props.columns.length > 0 && (
              <el-popover
                v-slots={reference}
                placement="bottom-end"
                popper-style={{ padding: 0, borderRadius: "12px" }}
                width={256}
                showArrow={false}
                trigger="click"
              >
                <ColumnSettings
                  columns={dynamicColumns.value}
                  onChange={columns => (dynamicColumns.value = columns)}
                  onReset={() => (dynamicColumns.value = cloneDeep(props.columns))}
                />
              </el-popover>
            )}
            {tool(
              t(
                isFullscreen.value
                  ? "tableTools.exit"
                  : "tableTools.fullscreen"
              ),
              <iconifyIconOffline
                icon={isFullscreen.value ? ExitFullscreen : Fullscreen}
              />,
              onFullscreen,
              isFullscreen.value
            )}
            {!hasHeading() && actions()}
          </div>
        </div>
        {slots.activeFilters?.()}
        {slots.default({
          size: size.value,
          dynamicColumns: dynamicColumns.value
        })}
      </div>
    );

    return () => hasHeading() ? (
      <section
        class={["owl-list-pane", "owl-list-section", { "is-fullscreen": isFullscreen.value }]}
      >
        <header class="owl-page-heading">
          <div class="owl-page-intro">
            <Breadcrumb parentsOnly />
            <h2 aria-description={props.description}>
              {props.title}
              {!slots.summary && props.total != null && <span class="owl-result-count">{props.total}</span>}
            </h2>
          </div>
          {actions()}
        </header>
        {slots.summary?.()}
        {slots.aside ? (
          <div class="owl-list-pane owl-list-split">
            {slots.aside()}
            {panel()}
          </div>
        ) : panel()}
      </section>
    ) : panel();
  }
});

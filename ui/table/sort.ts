import { shallowRef } from "vue";

type SortEvent = {
  prop?: string;
  order?: "ascending" | "descending" | null;
};
type SortColumn = { prop?: string; type?: string; sortable?: boolean | string };
type SortParams = { sortField: string; sortOrder: "asc" | "desc" };

/** 每个分页表独立维护排序。只有最新一次有效请求才可更新服务端名单。 */
export function useTableSort(
  pagination: { currentPage?: number; pageSize?: number },
  search: () => unknown
) {
  const allowed = shallowRef<ReadonlySet<string>>(new Set());
  const selected = shallowRef<SortParams>();

  function accept(fields?: readonly string[]) {
    const next = new Set(fields ?? []);
    if (selected.value && !next.has(selected.value.sortField)) selected.value = undefined;
    if (next.size !== allowed.value.size || [...next].some(key => !allowed.value.has(key))) {
      allowed.value = next;
    }
  }

  function params() {
    return {
      page: pagination.currentPage,
      pageSize: pagination.pageSize,
      ...selected.value
    };
  }

  function change({ prop, order }: SortEvent) {
    if (order && (!prop || !allowed.value.has(prop))) return;
    selected.value = prop && order
      ? { sortField: prop, sortOrder: order === "ascending" ? "asc" : "desc" }
      : undefined;
    pagination.currentPage = 1;
    void search();
  }

  // 基于表格工具栏当前列生成，保留用户的显隐、拖拽顺序和自定义渲染。
  function bind<T extends SortColumn>(columns: readonly T[]) {
    const fields = allowed.value;
    return {
      columns: columns.map(column => {
        const canSort = column.prop && fields.has(column.prop)
          && !["selection", "index", "expand"].includes(column.type ?? "");
        return canSort
          ? { ...column, sortable: "custom" as const }
          : column.sortable ? { ...column, sortable: false as const } : column;
      }),
      onSortChange: change
    };
  }

  // 自定义网格与 OwlTable 共用字段校验、三态切换和翻页逻辑。
  function direction(prop: string) {
    return selected.value?.sortField === prop ? selected.value.sortOrder : undefined;
  }

  function toggle(prop: string) {
    if (!allowed.value.has(prop)) return;
    const current = direction(prop);
    change({ prop, order: current === "asc" ? "descending" : current === "desc" ? null : "ascending" });
  }

  return { accept, params, bind, direction, toggle, canSort: (prop: string) => allowed.value.has(prop) };
}

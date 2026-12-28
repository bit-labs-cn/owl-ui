import assert from "node:assert/strict";
import { test } from "node:test";
import { reorderColumns } from "../layouts/default/components/RePureTableBar/src/columnOrder.ts";

const columns = ["选择", "名称", "隐藏", "状态", "时间", "操作"];
const visible = [0, 1, 3, 4, 5].map(index => ({
  index, fixed: index === 0 || index === 5
}));

test("跨过隐藏列拖动后仍可按原位置恢复隐藏字段", () => {
  const result = reorderColumns(columns, visible, 1, 3);
  assert.deepEqual(result, ["选择", "状态", "隐藏", "时间", "名称", "操作"]);
  assert.deepEqual(reorderColumns(result, visible, 3, 1), columns);
  assert.equal(columns[1], "名称");
});

test("固定列、越界及原位移动不改变顺序", () => {
  for (const [from, to] of [[0, 1], [1, 0], [3, 4], [4, 2], [-1, 0], [3, 5], [2, 2]]) {
    assert.equal(reorderColumns(columns, visible, from, to), columns);
  }
  const middle = visible.map(entry => ({ ...entry, fixed: entry.index === 3 }));
  assert.equal(reorderColumns(columns, middle, 1, 3), columns);
});

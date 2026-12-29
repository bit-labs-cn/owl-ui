import assert from "node:assert/strict";
import { test } from "node:test";
import { reactive, ref } from "vue";
import { useTableSort } from "../ui/table/sort.ts";

test("自定义表头按服务端名单切换排序，翻页和自动刷新沿用选择", () => {
  const page = ref(3);
  const calls = [];
  const sort = useTableSort(reactive({ currentPage: page }), () => {
    calls.push(sort.params());
  });
  sort.accept(["trapped", "createdAt"]);
  sort.toggle("contact");
  assert.equal(calls.length, 0);
  assert.equal(sort.canSort("contact"), false);

  sort.toggle("trapped");
  assert.equal(page.value, 1);
  assert.equal(sort.direction("trapped"), "asc");
  page.value = 2;
  sort.accept(["trapped", "createdAt"]);
  assert.equal(sort.params().page, 2);
  assert.equal(sort.params().sortField, "trapped");
  sort.toggle("trapped");
  sort.toggle("trapped");
  assert.deepEqual(calls.map(p => p.sortOrder), ["asc", "desc", undefined]);
  assert.equal(sort.params().sortField, undefined);

  sort.toggle("trapped");
  sort.toggle("createdAt");
  assert.equal(sort.direction("trapped"), undefined);
  assert.equal(sort.direction("createdAt"), "asc");
  sort.accept([]);
  assert.equal(sort.direction("createdAt"), undefined);
});

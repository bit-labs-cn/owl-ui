import assert from "node:assert/strict";
import { test } from "node:test";
import { selectionFrames, vSlideSelection } from "../layouts/default/shell/hooks/slideSelection.ts";
import { pressFeedback } from "../layouts/default/components/buttonMotion.ts";

const box = (left, top, width = 100, height = 40) => ({ left, top, width, height });

function motionPreference(t, reduced) {
  const original = globalThis.window;
  globalThis.window = {
    matchMedia(query) {
      assert.equal(query, "(prefers-reduced-motion: reduce)");
      return { matches: reduced };
    }
  };
  t.after(() => {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  });
}

test("侧栏与页签只变换选中背景，支持不同宽度和反向移动", () => {
  const down = selectionFrames(box(12, 20), box(12, 120));
  assert.equal(down[0].transform, "translate(0px, -100px) scale(1, 1)");
  assert.equal(down.at(-1).transform, "none");
  const left = selectionFrames(box(120, 0, 84), box(0, 0));
  assert.equal(left[0].transform, "translate(120px, 0px) scale(0.84, 1)");
  assert.deepEqual(selectionFrames(box(0, 0), box(0, 0)), []);
  assert.deepEqual(selectionFrames(box(0, 0, 0), box(120, 0)), []);
});

function bounds(frame, target) {
  if (frame.transform === "none") return target;
  const [x, y, sx, sy] = frame.transform.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
  return box(target.left + x, target.top + y, target.width * sx, target.height * sy);
}

test("胶囊前缘先拉伸，尾部追上后越过落点并回弹", () => {
  const start = box(12, 0, 216, 42);
  const target = box(12, 44, 216, 42);
  const frames = selectionFrames(start, target);
  const positions = frames.map(frame => bounds(frame, target));
  const early = positions.find(r => r.height > 45);
  assert.ok(Math.abs(early.top) < 1);
  assert.ok(positions.some(r => r.height > 60 && r.width < start.width));
  assert.ok(positions.some(r => r.top > target.top && r.height < target.height));
  assert.ok(positions.some(r => r.top < target.top && r.height > target.height && r.top > 40));
  assert.deepEqual(positions.at(-1), target);
});

test("长距离切换限制拖尾，横向不同宽度的页签在缩放中仍保持圆端", () => {
  const tab = box(0, 0, 100, 34);
  const sideways = selectionFrames(box(800, 0, 84, 34), tab);
  const rows = sideways.map(frame => bounds(frame, tab));
  assert.ok(rows.some(r => r.width > 126 && r.height < tab.height));
  assert.ok(rows.every(r => r.width <= 156 && r.height > 30));
  for (const [i, frame] of sideways.entries()) {
    const [rx, ry] = frame.borderRadius.split(" / ").map(parseFloat);
    const row = rows[i];
    assert.ok(Math.abs(rx * row.width / tab.width - row.height / 2) < 0.001);
    assert.ok(Math.abs(ry * row.height / tab.height - row.height / 2) < 0.001);
  }
  const end = box(8, 800, 38, 42);
  const icons = selectionFrames(box(8, 0, 38, 42), end);
  assert.ok(icons.every(frame => bounds(frame, end).height <= 84));
});

test("快速切换从运动中的位置接续，卸载时终止动画", t => {
  motionPreference(t, false);
  let top = 0;
  const moves = [];
  const marker = {
    getBoundingClientRect: () => box(0, top),
    animate(frames) {
      const animation = { frames, cancel() { this.cancelled = true; } };
      moves.push(animation);
      return animation;
    }
  };
  const root = { querySelector: () => marker };
  vSlideSelection.beforeUpdate(root, { oldValue: "a", value: "b" });
  top = 100;
  vSlideSelection.updated(root);
  top = 60;
  vSlideSelection.beforeUpdate(root, { oldValue: "b", value: "c" });
  top = 180;
  vSlideSelection.updated(root);
  assert.equal(moves[0].cancelled, true);
  assert.equal(moves[1].frames[0].transform, "translate(0px, -120px) scale(1, 1)");
  vSlideSelection.beforeUnmount(root);
  assert.equal(moves[1].cancelled, true);
});

test("开启减少动态效果后不测量菜单、不播放回弹", t => {
  motionPreference(t, true);
  const root = { querySelector: () => assert.fail("不应测量菜单") };
  vSlideSelection.beforeUpdate(root, { oldValue: "a", value: "b" });
  vSlideSelection.updated(root);
  pressFeedback({ currentTarget: { matches: () => false, animate: () => assert.fail("不应回弹") } });
});

test("禁用与加载中的按钮不响应，行内操作反馈更短", t => {
  motionPreference(t, false);
  const durations = [];
  for (const state of [".is-disabled", ".is-loading", ".is-link", ".el-button--primary"]) {
    pressFeedback({ currentTarget: {
      matches: selector => selector.includes(state),
      animate(frames, options) {
        assert.equal(frames.at(-1).scale, "1");
        durations.push(options.duration);
      }
    } });
  }
  assert.equal(durations.length, 2);
  assert.ok(durations[0] < durations[1]);
});

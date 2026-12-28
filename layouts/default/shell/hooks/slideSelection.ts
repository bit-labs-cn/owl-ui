import type { ObjectDirective } from "vue";

type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

function smooth(t: number) {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
}

// 两端的速度都回到零，让压缩、回弹和停止之间平滑衔接。
function pulse(t: number, start: number, end: number) {
  if (t <= start || t >= end) return 0;
  return Math.sin(Math.PI * (t - start) / (end - start)) ** 2;
}

/** 前缘先出发，尾部滞后追上。文字和点击区域始终保持原位。 */
export function selectionFrames(from: Box, to: Box): Keyframe[] {
  if (!from.width || !from.height || !to.width || !to.height) return [];
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1 &&
      from.width === to.width && from.height === to.height) return [];

  const cx = dx + (from.width - to.width) / 2;
  const cy = dy + (from.height - to.height) / 2;
  const horizontal = Math.abs(cx) > Math.abs(cy);
  const distance = Math.max(Math.abs(cx), Math.abs(cy));
  const maxStretch = Math.min(56, horizontal ? to.width * 0.65 : to.height);
  const inertia = Math.min(1, distance / 40);

  // 采样后整段交给 Web Animations 播放，不在逐帧回调里读取布局。
  const intervals = 32;
  return Array.from({ length: intervals + 1 }, (_, index) => {
    const t = index / intervals;
    const front = smooth(t / 0.57);
    const rear = smooth((t - 0.2) / 0.54);
    const progress = (front + rear) / 2;
    const impact = inertia * (pulse(t, 0.48, 0.88) - 0.32 * pulse(t, 0.76, 1));

    // 长距离跳转限制拉伸量，避免高亮覆盖整段菜单。
    const stretch = maxStretch * Math.tanh((front - rear) * distance / maxStretch);
    const along = 1 - 0.15 * impact;
    const across = 1 - 0.072 * stretch / maxStretch + 0.032 * impact;
    const baseWidth = from.width + (to.width - from.width) * progress;
    const baseHeight = from.height + (to.height - from.height) * progress;
    const width = horizontal ? baseWidth * along + stretch : baseWidth * across;
    const height = horizontal ? baseHeight * across : baseHeight * along + stretch;
    const remaining = 1 - progress - impact * Math.min(0.12, 6 / (distance || 1));
    const x = cx * remaining + (to.width - width) / 2;
    const y = cy * remaining + (to.height - height) / 2;
    const sx = width / to.width;
    const sy = height / to.height;
    // 抵消非等比缩放对圆角的影响，让胶囊两端始终为半圆。
    const radius = Math.min(width, height) / 2;
    return {
      offset: t,
      transform: index === intervals ? "none" : `translate(${x}px, ${y}px) scale(${sx}, ${sy})`,
      borderRadius: `${radius / sx}px / ${radius / sy}px`
    };
  });
}

const origins = new WeakMap<HTMLElement, Box>();
const flights = new WeakMap<HTMLElement, Animation>();

function clear(root: HTMLElement) {
  origins.delete(root);
  flights.get(root)?.cancel();
  flights.delete(root);
}

export const vSlideSelection: ObjectDirective<HTMLElement, string> = {
  beforeUpdate(root, { value, oldValue }) {
    if (value === oldValue) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clear(root);
      return;
    }
    const previous = root.querySelector<HTMLElement>(".owl-selection");
    const box = previous?.getBoundingClientRect();
    // 先读取正在运动的胶囊，再取消上一段，连续点击时不跳回起点。
    clear(root);
    if (box) origins.set(root, box);
  },
  updated(root) {
    const from = origins.get(root);
    if (!from) return;
    origins.delete(root);
    const target = root.querySelector<HTMLElement>(".owl-selection");
    if (!target?.animate) return;
    const to = target.getBoundingClientRect();
    const frames = selectionFrames(from, to);
    if (!frames.length) return;
    const distance = Math.hypot(from.left - to.left, from.top - to.top);
    const flight = target.animate(frames, {
      duration: 480 + Math.min(100, distance * 0.45)
    });
    flights.set(root, flight);
    flight.onfinish = () => {
      if (flights.get(root) === flight) flights.delete(root);
    };
  },
  beforeUnmount: clear
};

// 点击后回弹，不等待动画结束再触发业务事件。快捷键和触摸也走相同反馈。
export function pressFeedback(event: MouseEvent) {
  const el = event.currentTarget as HTMLElement;
  if (!el.animate || el.matches(":disabled, .is-disabled, .is-loading, [aria-disabled=true]")) return;
  if (document.documentElement.classList.contains("ws-reduce")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const compact = el.matches(".is-link, .is-text, .el-button--small");
  el.animate(
    [
      { scale: compact ? "0.94" : "0.96" },
      { scale: compact ? "1.01" : "1.018", offset: 0.55 },
      { scale: "1" }
    ],
    { duration: compact ? 180 : 240, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }
  );
}

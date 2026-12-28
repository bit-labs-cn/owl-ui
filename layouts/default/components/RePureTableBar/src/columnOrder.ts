/** 仅重排参与展示的可移动列。隐藏列与固定列保留在原位置。 */
export function reorderColumns<T>(
  columns: T[],
  visible: { index: number; fixed: boolean }[],
  from: number,
  to: number
): T[] {
  if (!visible[from] || !visible[to] || from === to) return columns;
  const segment = visible.slice(Math.min(from, to), Math.max(from, to) + 1);
  if (segment.some(entry => entry.fixed)) return columns;
  const result = columns.slice();
  const indices = visible.map(entry => entry.index);
  const ordered = indices.map(index => columns[index]);
  ordered.splice(to, 0, ordered.splice(from, 1)[0]);
  indices.forEach((index, i) => { result[index] = ordered[i]; });
  return result;
}

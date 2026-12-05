export const ROUND_SECONDS = 30;
export function inside(rect, point, padding = 0) {
  return !!point && point.x >= rect.x - padding && point.x <= rect.x + rect.width + padding && point.y >= rect.y - padding && point.y <= rect.y + rect.height + padding;
}
export function acceptsDrop(item, pointer, center) {
  return inside(item.targetRect, pointer, 12) || inside(item.targetRect, center, 12);
}
export const displaySeconds = milliseconds => Math.max(0, Math.ceil(milliseconds / 1000));

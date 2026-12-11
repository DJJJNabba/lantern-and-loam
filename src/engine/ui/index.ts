/** Public entry of the UI toolkit. Gameplay code uses `game.ui` (IUi from @/core/ui); these are for tools, tests and screens. */
export { Ui } from './ui';
export { UiFrameImpl, type DragInfo } from './widgets';
export type { TouchLayout } from './touch';
export { computeTouchLayout } from './touch';
export {
  SAFE_W, SAFE_H, clamp, contains, rect, setRect, safeBox, inset, centerIn, gridCell, gridSize, splitH, splitV, intersect,
  placeNear, placeAtPointer, placeAvoiding, insetScreen,
} from './geom';
export { numStr, formatNumber, ellipsize } from './frame';
export { springStep, easeOutBack, easeOutCubic, easeInCubic, type Spring } from './anim';
export { pickNext, firstInReadingOrder, type NavDir, type FocusItem } from './focus';
export { DragMachine, type DropResult } from './drag';
export { ScrollState, clampScroll, maxScroll } from './scroll';
export { glyphFor, keyLabel } from './prompt';

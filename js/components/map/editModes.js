// How a selected element can be changed on the map: by its shape, by moving, by rotating.
// Shared by the element panel and the bar over the map.

export const MODE_ICONS = { shape: 'edit', move: 'move', rotate: 'rotate' };

/** Modes for a geometry kind; circles and single points cannot be rotated */
export function editModes(kind) {
  if (kind === 'point') return ['move'];
  return kind === 'circle' ? ['shape', 'move'] : ['shape', 'move', 'rotate'];
}

/** Key under map.panel.modeHint for the hint of a mode */
export function modeHintKey(kind, mode) {
  if (kind === 'point') return 'move';
  if (mode !== 'shape') return mode;
  if (kind === 'circle') return 'shapeCircle';
  if (kind === 'line') return 'shapeLine';
  return 'shape';
}

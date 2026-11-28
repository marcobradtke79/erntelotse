// How a selected element can be changed on the map: by its shape, by moving, by rotating.
// Shared by the element panel and the bar over the map.

export const MODE_ICONS = { shape: 'edit', move: 'move', rotate: 'rotate' };

/** Modes for a geometry kind; circles and single points cannot be rotated */
export function editModes(kind) {
  if (kind === 'point') return ['move'];
  return kind === 'circle' ? ['shape', 'move'] : ['shape', 'move', 'rotate'];
}

/** Key under map.panel.modeHint for the hint of a mode; `advanced`: corners can be added and removed */
export function modeHintKey(kind, mode, advanced = false) {
  if (kind === 'point') return 'move';
  if (mode !== 'shape') return mode;
  if (kind === 'circle') return 'shapeCircle';
  if (kind === 'line') return 'shapeLine';
  return advanced ? 'shapeAdvanced' : 'shape';
}

/** Side fields are offered up to this many corners */
export const MAX_SIDE_FIELDS = 8;

/** Letter of a side: a, b, c, … */
export const sideLetter = (index) => String.fromCharCode(97 + index);

// Which open aerial photo source covers a place. Pure module.

import { pointInPolygon } from './geometry.js';

/**
 * The first source whose outline contains the location ({ lat, lng }), or null.
 * @param sources entries like those in js/data/aerialSources.js
 */
export function aerialSourceFor(location, sources) {
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lng)) return null;
  return sources.find((source) => pointInPolygon([location.lng, location.lat], source.outline)) ?? null;
}

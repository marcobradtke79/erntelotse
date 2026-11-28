import { describe, test, expect } from './harness.js';
import { aerialSourceFor } from '../js/logic/aerial.js';
import { AERIAL_SOURCES } from '../js/data/aerialSources.js';

const at = (lng, lat) => aerialSourceFor({ lat, lng }, AERIAL_SOURCES)?.id ?? null;

describe('aerial photo source for a place', () => {
  test('places in North Rhine-Westphalia are covered', () => {
    const inside = { Ratingen: [6.85, 51.30], Cologne: [6.96, 50.94], Aachen: [6.08, 50.78], Muenster: [7.63, 51.96], Bielefeld: [8.53, 52.02], Siegen: [8.02, 50.87], Minden: [8.92, 52.29], Paderborn: [8.75, 51.72], Kleve: [6.14, 51.79], Bonn: [7.10, 50.73], Hoexter: [9.38, 51.77] };
    expect(Object.entries(inside).filter(([, [lng, lat]]) => at(lng, lat) !== 'nw').map(([name]) => name)).toEqual([]);
  });
  test('places outside are not', () => {
    const outside = { Osnabrueck: [8.05, 52.28], Venlo: [6.17, 51.37], Koblenz: [7.60, 50.36], Kassel: [9.48, 51.31], Hannover: [9.73, 52.37], Enschede: [6.89, 52.22], Liege: [5.57, 50.63], Korbach: [8.87, 51.27], Altenkirchen: [7.65, 50.69], Madrid: [-3.70, 40.42] };
    expect(Object.entries(outside).filter(([, [lng, lat]]) => at(lng, lat) !== null).map(([name]) => name)).toEqual([]);
  });
  test('no place, no source', () => {
    expect(aerialSourceFor(null, AERIAL_SOURCES)).toBe(null);
    expect(aerialSourceFor({ lat: 51.3, lng: 6.85 }, [])).toBe(null);
  });
  test('every source is a keyless https service with a closed outline', () => {
    for (const source of AERIAL_SOURCES) {
      expect(source.url.startsWith('https://') && !source.url.includes('?')).toBeTruthy();
      expect(source.outline.length >= 4 && Boolean(source.layers) && Boolean(source.attribution)).toBeTruthy();
    }
  });
});

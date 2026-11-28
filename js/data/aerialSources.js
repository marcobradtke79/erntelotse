// Open aerial photos that can be shown as a map background (docs/concept.md §8).
// Only sources whose licence allows any use without a key are listed; each is offered
// only for gardens inside its `outline`.
//
// url, layers: WMS service (must offer EPSG:3857) and its layer
// outline: rough border as [longitude, latitude] corners – a few kilometres off in places
// maxNativeZoom: zoom level that matches the photo's resolution; beyond it the map enlarges

export const AERIAL_SOURCES = [
  {
    id: 'nw',
    // Geobasis NRW, digital orthophotos (10 cm). Licence: Datenlizenz Deutschland – Zero 2.0
    // (https://www.govdata.de/dl-de/zero-2-0), read from the service description on 2026-11-28.
    url: 'https://www.wms.nrw.de/geobasis/wms_nw_dop',
    layers: 'nw_dop_rgb',
    attribution: '&copy; <a href="https://www.bezreg-koeln.nrw.de/geobasis-nrw">Geobasis NRW</a>',
    maxNativeZoom: 20,
    outline: [
      [5.87, 51.05], [6.08, 51.17], [6.22, 51.36], [6.22, 51.50], [6.10, 51.62], [5.95, 51.80], [6.12, 51.90],
      [6.40, 51.86], [6.72, 51.90], [6.83, 51.98], [6.70, 52.05], [6.98, 52.22], [7.05, 52.25], [7.30, 52.27],
      [7.45, 52.34], [7.60, 52.47], [7.72, 52.40], [7.95, 52.30], [7.93, 52.22], [8.00, 52.17], [8.12, 52.08],
      [8.30, 52.13], [8.42, 52.15], [8.45, 52.27], [8.40, 52.42], [8.50, 52.50], [8.65, 52.53], [8.72, 52.40],
      [9.00, 52.50], [9.10, 52.47], [8.98, 52.27], [9.00, 52.18], [9.13, 52.08], [9.28, 51.97], [9.22, 51.88],
      [9.43, 51.80], [9.45, 51.64], [9.20, 51.44], [8.92, 51.38], [8.68, 51.33], [8.77, 51.22], [8.70, 51.08],
      [8.55, 51.02], [8.48, 50.90], [8.35, 50.86], [8.25, 50.80], [8.17, 50.74], [8.14, 50.68], [8.03, 50.74],
      [7.97, 50.82], [7.84, 50.84], [7.70, 50.82], [7.55, 50.74], [7.35, 50.71], [7.25, 50.60], [6.95, 50.55],
      [6.80, 50.47], [6.55, 50.38], [6.40, 50.32], [6.32, 50.45], [6.18, 50.55], [6.17, 50.65], [5.98, 50.76],
      [6.08, 50.90], [6.00, 50.98],
    ],
  },
];

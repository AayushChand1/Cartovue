# CartoVue

Compare map styles, tiles and datasets side by side, with a swipe, a lens or a fade.
Everything runs in the browser. Your data never leaves your computer.

## Run it
Open `index.html` in a browser. It needs an internet connection the first time (map tiles, fonts and the file converters).

For offline helpers and some browsers' stricter file rules, serve the folder instead:

    python3 -m http.server
    # then open http://localhost:8000

## What it does
- **Compare modes:** side by side, swipe, lens and fade, for one to four maps.
- **Sources:** map styles (style.json), TileJSON, raster tiles (`{z}/{x}/{y}`), vector tiles (`.pbf`, `.mvt`), PMTiles, WMS.
- **Files:** GeoJSON, TopoJSON, KML, GPX, Shapefile (.zip or .shp), GeoPackage, CSV (lat/lon), GeoTIFF.
- **Layers:** put several datasets on one map. Files with mixed geometry become one layer per type. Each layer has its own style, visibility and zoom.
- **Styling:** fill, stroke, line patterns, points, colour by field, raster colour ramps, hue, brightness, contrast, opacity.
- **Basemap:** built-in styles, opacity, or your own style, tiles or GeoTIFF.
- **Layout styles:** Standard, Captions, Poster (banner, card, text) and Clean, with custom map names.
- **Export:** PNG image, WebM video (swipe or fade), session file (keeps uploaded data), embed code, share link.
- **Bookmarks, right-click coordinates with a pin, full screen, dark mode, keyboard shortcuts (press ?).**

## Files
- `index.html` the whole tool
- `sw.js` optional offline helper (needs http, not a file:// page)
- `cartovue-logo.svg`, `cartovue-wordmark.svg` logo files

## Notes
- GeoTIFF files in other coordinate systems are converted in the browser. Unusual EPSG codes are looked up online.
- Map data credits are behind the (i) button on each map. Keep them when you publish a result.
- Third party pieces: MapLibre GL JS, OpenFreeMap, Carto basemaps, OpenStreetMap data, togeojson, topojson-client, shpjs, sql.js, geotiff.js, proj4, PMTiles. Check each licence before redistributing.

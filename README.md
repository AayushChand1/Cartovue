# CartoVue

Compare up to four maps side by side, with a swipe, a lens or a fade.
Everything runs in the browser. Your data never leaves your computer.

## Run it
Open `index.html` in a browser. It needs an internet connection for the map tiles, and the first time also for the map engine, the fonts and the file converters.

If you want the offline helper, serve the folder instead:

    python3 -m http.server
    # then open http://localhost:8000

## How it works
A comparison has one to four maps, called A, B, C and D. Every map is the same kind of thing: a basemap with any number of layers on top. Each map keeps its own colour everywhere, so you can always tell which one you are looking at.

1. **Add data.** Drop files on a map, press **Add layer** or **Add a map**, or paste a link.
2. **Compare.** Pick side by side, swipe, lens or fade at the top.
3. **Style.** Click a layer or a basemap in the panel.
4. **Present.** Add a title, captions and a source note.
5. **Save & share.** Export an image or a video, copy a link, or save a project.

## What it reads
- **Files:** GeoJSON, TopoJSON, KML, KMZ, GPX, Shapefile (.zip or .shp), GeoPackage, CSV with latitude and longitude, GeoTIFF, PMTiles, style.json.
- **Links:** map styles, TileJSON, `{z}/{x}/{y}` tiles (raster or vector), PMTiles, WMS, or any file type above.

## What it does
- **Styling:** fill, stroke, line patterns, points, colour by field, raster colour ramps, hue, brightness, contrast, opacity.
- **Basemap:** built-in styles, or your own style, tiles or GeoTIFF, with opacity.
- **Click a feature** to see its attributes on every map at that point. Right-click anywhere for coordinates.
- **Styles for presenting:** Standard, Captions, Poster and Clean. What you see is what gets exported.
- **Export:** PNG up to several times screen size, or a swipe or fade video (MP4 where the browser can record it, otherwise WebM).
- **Share:** a link or embed code. Uploaded files are not part of a link, so save a project to pass those on.
- **Saves as you go:** your work, uploads included, is still there when you come back in the same browser. Links and session files from the earlier version still open.
- **Bookmarks, dark mode, undo** for removing maps and layers.

## Keyboard
| Key | What it does |
| --- | --- |
| 1 2 3 4 | Side by side, swipe, lens, fade |
| A | Add a map or data |
| M | Show or hide the panel |
| E | Export image |
| B | Bookmarks |
| F | Full screen |
| D | Dark mode |
| Arrows | Move a focused divider, lens or slider |
| ? | This list |

## Files
- `index.html` the whole tool
- `sw.js` optional offline helper (needs http, not a file:// page). It keeps the page, the libraries and the fonts, not map tiles.
- `cartovue-logo.svg`, `cartovue-wordmark.svg` logo files

## Notes
- GeoTIFF files in other coordinate systems are converted in the browser. Unusual EPSG codes are looked up online.
- Map data credits are behind the (i) button. Keep them when you publish a result.
- Third party pieces: MapLibre GL JS, OpenFreeMap, Carto basemaps, OpenStreetMap data, togeojson, topojson-client, shpjs, sql.js, geotiff.js, proj4, PMTiles. Check each licence before redistributing.

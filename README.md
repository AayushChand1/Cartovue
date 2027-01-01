# CartoVue

Compare up to four maps side by side, with a swipe, a lens or a fade.
Everything runs in the browser. Your data never leaves your computer.

## Run it
Download the whole folder and open `index.html` in a browser. It needs an internet connection for the map tiles, and the first time also for the map engine, the fonts and the file converters.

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
- **Files:** GeoJSON, TopoJSON, KML, KMZ, GPX, OpenStreetMap (.osm, not .osm.pbf), Shapefile (.zip or .shp), GeoPackage, CSV with latitude and longitude, GeoTIFF, PMTiles, style.json.
- **Links:** map styles, TileJSON, `{z}/{x}/{y}` tiles (raster or vector), PMTiles, WMS, or any file type above.

## What it does
- **Styling:** fill, stroke, line patterns, points, colour by field, raster colour ramps, hue, brightness, contrast, opacity.
- **Labels:** write any attribute on the map, with your choice of size, font, style, colour, outline or box, position and starting zoom. Not available for vector tile layers.
- **Copy a style** from one layer and paste it onto another, or onto a whole group, from the ⋯ menu. It also works between CartoVue tabs in the same browser.
- **Order and groups:** drag layers up, down, into a group or onto another map. A group can be folded, hidden, renamed and styled at once.
- **Manual review:** click a feature and mark it right, wrong or anything you type. It goes into a `manual_review` column, which only exists once you use it. Your original file is not changed: download the layer as GeoJSON or CSV to get the column. Not available for vector tile layers.
- **Baato basemap:** needs your own key from [baato.io](https://baato.io). CartoVue asks for it the first time and keeps it in your browser only, so people you share a link with need their own.
- **Matching cursor:** side by side, a dot shows the place under your mouse on the other maps.
- **Basemap:** built-in styles (OpenFreeMap, Carto, OpenStreetMap, Baato, Esri satellite), or your own style, tiles or GeoTIFF, with opacity.
- **Tile borders:** turn them on in the ⋯ menu to see each tile’s number and size. Under each map you can choose which of its sources they describe.
- **Click a feature** to see its attributes on every map at that point. Right-click anywhere for coordinates.
- **Styles for presenting:** Standard, Captions, Poster and Clean. What you see is what gets exported.
- **Export:** PNG up to several times screen size, or a swipe or fade video (MP4 where the browser can record it, otherwise WebM).
- **Share:** a link or embed code. An embed carries a small “Made with CartoVue” link that opens the comparison in the full tool. Uploaded files and reviews are not part of a link, so save a project to pass those on.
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
| Alt + up or down | Move a focused layer or group |
| ? | This list |

## Files
There is no build step. Edit a file, reload the page. Keep the folder together: `index.html` needs `css/` and `js/` beside it.

- `index.html` the page itself: header, panel, map area, dialogs and icons
- `css/` the look, loaded in this order
  - `base.css` colours, light and dark theme, buttons and fields
  - `panel.css` header and left panel
  - `map.css` maps, dividers, lenses, names, title card and the bar below
  - `dialogs.css` menus, dialogs and messages
  - `screens.css` full screen, embedding, tablets and phones
- `js/` the behaviour, loaded in this order. The files share one scope, so the order matters.
  - `theme.js` picks light or dark before the page is drawn
  - `basics.js` small helpers, messages and questions
  - `read.js` reading files and links
  - `maps.js` maps, layers and basemaps
  - `compare.js` side by side, swipe, lens and fade
  - `panel.js` the left panel, adding data, drag and drop
  - `labels.js` attributes written on the map
  - `present.js` titles, captions and names
  - `point.js` the card shown when you click the map
  - `export.js` images and video
  - `save.js` projects, links, autosave and offline use
  - `layers.js` the list of layers: groups, dragging, copying styles
  - `review.js` manual review and downloading a layer
  - `borders.js` which source the tile borders describe
  - `actions.js` what each button and key does
  - `start.js` opens the last work or a shared link
- `sw.js` optional offline helper (needs http, not a file:// page). It keeps the page, the libraries and the fonts, not map tiles. List new files in it.
- `favicon.svg`, `cartovue-logo.svg`, `cartovue-wordmark.svg` icon and logo files

## Notes
- GeoTIFF files in other coordinate systems are converted in the browser. Unusual EPSG codes are looked up online.
- Map data credits are behind the (i) button. Keep them when you publish a result.
- Third party pieces: MapLibre GL JS, OpenFreeMap, Carto basemaps, Baato Maps, Esri World Imagery, OpenStreetMap data, togeojson, osmtogeojson, topojson-client, shpjs, sql.js, geotiff.js, proj4, PMTiles. Check each licence before redistributing.

## Author
Tool by [Aayush Chand](https://aayush-chand.com.np/).

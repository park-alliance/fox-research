# Fox research

A map game for learning geography: countries, plus rivers, deserts, seas and lakes. First draft.

## How it plays
- Pick a continent (or the whole world) on the oval world map, then choose **Countries** or **Rivers, deserts & seas**.
- **Study first** lets you tap places to see their names, or show all names, before starting a round.
- In a round, tap the place you're asked to find. 3 points first try, 2 after one miss, 1 after two.
- Each miss greys out the far half of the remaining places. After three misses the answer is shown in yellow.
- Places you've done stay on the map.

## Running it
It's a static page. `index.html` loads `data.json` with `fetch`, so serve the folder over HTTP rather than opening the file directly:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

Libraries load from CDNs: d3 7.9.0, d3-geo-projection 4.0.0, topojson-client 3.1.0.

## Map data
`data.json` is a TopoJSON file built by `tools/build-data.js` from:
- [world-atlas](https://github.com/topojson/world-atlas) 50m countries (Natural Earth), with names and continents from [world-countries](https://github.com/mledoze/countries)
- Natural Earth rivers, lakes, marine areas and geography regions (deserts)

To rebuild: `npm i world-atlas@2 world-countries topojson-client topojson-server topojson-simplify d3-geo@3`, download the Natural Earth GeoJSON files listed in the script into a folder, then `node tools/build-data.js <that folder> data.json`.

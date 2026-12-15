// Build us.json: the 50 US states from us-atlas, lightly simplified.
const fs = require('fs');
const simp = require('topojson-simplify');
const topo = require('topojson-client');
let t = JSON.parse(JSON.stringify(require('us-atlas/states-10m.json')));
t.objects.states.geometries = t.objects.states.geometries.filter(g => +g.id < 57 && g.id !== '11').map(g => ({ ...g, properties: { n: g.properties.name, q: 1 } }));
delete t.objects.nation; delete t.objects.counties;
t = simp.presimplify(t, simp.sphericalTriangleArea);
t = simp.simplify(t, 1e-8);
t = topo.quantize(t, 3e4);
fs.writeFileSync(process.argv[2], JSON.stringify(t));
console.log(t.objects.states.geometries.length, fs.statSync(process.argv[2]).size);

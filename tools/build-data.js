// Build game data: countries (with continent + display name) and nature features.
const fs = require('fs');
const path = require('path');
const topo = require('topojson-client');
const server = require('topojson-server');
const simp = require('topojson-simplify');
const d3 = require('d3-geo');
const wc = require('world-countries');
const NE = process.argv[2];
const OUT = process.argv[3];
const world = require('world-atlas/countries-50m.json');

const byN = Object.fromEntries(wc.map(x => [x.ccn3, x]));
const geoms = world.objects.countries.geometries;
// merge breakaway pieces into parents
const mergeInto = { 'Somaliland': '706', 'N. Cyprus': '196', 'Siachen Glacier': '356' };
const extraQ = { 'W. Sahara': 1, 'Palestine': 1, 'Taiwan': 1, 'Greenland': 1, 'Kosovo': 1 };
const nameFix = { '180': 'DR Congo', '178': 'Republic of the Congo', '384': "Côte d'Ivoire", '748': 'Eswatini', '732': 'Western Sahara', '840': 'United States', '275': 'Palestine', '807': 'North Macedonia', '203': 'Czechia', '336': 'Vatican City' };
function contOf(x, name) {
  if (name === 'Kosovo') return ['eu'];
  if (!x) return [];
  const r = x.region, s = x.subregion;
  if (r === 'Africa') return ['af'];
  if (r === 'Europe') return x.ccn3 === '643' ? ['eu', 'as'] : ['eu'];
  if (r === 'Asia') return x.ccn3 === '792' ? ['as', 'eu'] : ['as'];
  if (r === 'Oceania') return ['oc'];
  if (r === 'Americas') return s === 'South America' ? ['sa'] : ['na'];
  return [];
}
const feats = [];
for (const g of geoms) {
  const nm = g.properties.name;
  if (mergeInto[nm] || nm === 'Indian Ocean Ter.') continue;
  const kids = geoms.filter(h => h === g || (g.id && mergeInto[h.properties.name] === g.id));
  const geometry = kids.length > 1 ? topo.merge(world, kids) : topo.feature(world, g).geometry;
  const x = byN[g.id];
  const q = (x && x.independent) || extraQ[nm] ? 1 : 0;
  feats.push({ type: 'Feature', properties: { n: nameFix[g.id] || (x ? x.name.common : nm), c: contOf(x, nm).join(' '), q }, geometry });
}

// ---- nature ----
const read = f => JSON.parse(fs.readFileSync(path.join(NE, f + '.geojson'), 'utf8')).features;
const nature = [];
const rivers = {
  'Nile': ['Nile', 'El Bahr el Abyad', 'Bahr el Jebel', 'Albert Nile', 'Victoria Nile', 'Rosetta Branch', 'Damietta Branch'],
  'Blue Nile': ['El Bahr el Azraq', 'Abay'],
  'Congo': ['Congo', 'Lualaba'], 'Niger': ['Niger'], 'Zambezi': ['Zambezi'], 'Orange': ['Orange'], 'Limpopo': ['Limpopo'],
  'Senegal': ['Sénégal'], 'Volta': ['Volta'], 'Okavango': ['Okavango', 'Cubango'], 'Ubangi': ['Ubangi'],
  'Amazon': ['Amazonas'], 'Paraná': ['Paraná'], 'Orinoco': ['Orinoco'], 'São Francisco': ['São  Francisco'], 'Madeira': ['Madeira'],
  'Mississippi': ['Mississippi'], 'Missouri': ['Missouri'], 'Ohio': ['Ohio'], 'Colorado': ['Colorado'], 'Rio Grande': ['Rio Grande'],
  'Columbia': ['Columbia'], 'Yukon': ['Yukon'], 'Mackenzie': ['Mackenzie'], 'St. Lawrence': ['St. Lawrence'],
  'Danube': ['Danube', 'Donau', 'Bratul Chillia', 'Bratul Sulina', 'Bratul Sfintu Gheorghe'], 'Rhine': ['Rhein', 'Rhin', 'Rhine', 'Nederrijn', 'Waal', 'Lek'],
  'Volga': ['Volga'], 'Dnieper': ['Dnipro', 'Dnepre'], 'Loire': ['Loire'], 'Elbe': ['Elbe'], 'Thames': ['Thames'], 'Seine': ['Seine'], 'Po': ['Po'], 'Vistula': ['Vistula'], 'Don': ['Don'],
  'Yangtze': ['Yangtze', 'Chang Jiang', 'Jinsha', 'Tongtian', 'Tuotuo'], 'Yellow River': ['Huang'], 'Mekong': ['Mekong', 'Lancang'],
  'Ganges': ['Ganges'], 'Indus': ['Indus'], 'Brahmaputra': ['Brahmaputra', 'Yarlung', 'Dihang'], 'Euphrates': ['Euphrates', 'Al Furat', 'Firat'], 'Tigris': ['Tigris', 'Dicle'],
  'Ob': ['Ob'], 'Yenisei': ['Yenisey'], 'Lena': ['Lena'], 'Amur': ['Amur', 'Heilong Jiang'], 'Irrawaddy': ['Ayeyarwady'],
  'Murray': ['Murray'], 'Darling': ['Darling', 'Barwon'],
};
const rv = read('ne_50m_rivers_lake_centerlines');
for (const [name, parts] of Object.entries(rivers)) {
  const lines = [];
  for (const f of rv) if (parts.includes(f.properties.name)) {
    const g = f.geometry; if (g.type === 'LineString') lines.push(g.coordinates); else lines.push(...g.coordinates);
  }
  if (!lines.length) { console.error('missing river', name); continue; }
  nature.push({ type: 'Feature', properties: { n: name + (['Nile', 'Blue Nile', 'Yellow River', 'Rio Grande'].includes(name) ? '' : ' River'), k: 'river' }, geometry: { type: 'MultiLineString', coordinates: lines } });
}
const deserts = { 'SAHARA': 'Sahara Desert', 'KALAHARI DESERT': 'Kalahari Desert', 'NAMIB DESERT': 'Namib Desert', 'NUBIAN DESERT': 'Nubian Desert', 'LIBYAN DESERT': 'Libyan Desert',
  'GOBI DESERT': 'Gobi Desert', 'RUB’ AL KHALI': 'Arabian Desert (Empty Quarter)', 'THAR DESERT': 'Thar Desert', 'SYRIAN DESERT': 'Syrian Desert', 'GARAGUM DESERT': 'Karakum Desert', 'QIZILQUM DESERT': 'Kyzylkum Desert', 'TAKLIMAKAN DESERT': 'Taklamakan Desert',
  'GREAT SANDY DESERT': 'Great Sandy Desert', 'GREAT VICTORIA DESERT': 'Great Victoria Desert', 'Gibson Desert': 'Gibson Desert',
  'DESIERTO DE ATACAMA': 'Atacama Desert', 'CHIHUAHUAN DESERT': 'Chihuahuan Desert', 'SONORAN DESERT': 'Sonoran Desert' };
for (const f of read('ne_50m_geography_regions_polys')) {
  const n = deserts[f.properties.NAME]; if (!n || f.properties.FEATURECLA !== 'Desert') continue;
  nature.push({ type: 'Feature', properties: { n, k: 'desert' }, geometry: f.geometry });
}
const tc = s => s.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase()).replace(/ Of /g, ' of ');
for (const f of read('ne_50m_geography_marine_polys')) {
  const p = f.properties;
  if (!p.name || p.scalerank > 3 || p.featurecla === 'river' || p.featurecla === 'reef') continue;
  if (['Golfo de California', 'Gulf of Honduras', 'James Bay', 'Amundsen Sea', 'Bellingshausen Sea', 'Laccadive Sea', 'Luzon Strait', 'Bahía de Campeche', 'Ross Sea', 'Weddell Sea', 'Scotia Sea', 'Southern Ocean'].includes(p.name)) continue;
  const n = p.name === 'Golfo de California' ? 'Gulf of California' : tc(p.name);
  nature.push({ type: 'Feature', properties: { n, k: p.featurecla === 'ocean' ? 'ocean' : 'sea' }, geometry: f.geometry });
}
const lakes = ['Lake Victoria', 'Lake Tanganyika', 'Lake Malawi', 'Lake Chad', 'Lake Turkana', 'Lake Volta', 'Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 'Lake Ontario', 'Great Bear Lake', 'Great Slave Lake', 'Lake Winnipeg', 'Great Salt Lake',
  'Lake Baikal', 'Lake Balkhash', 'Lake Ladoga', 'Lago Titicaca', 'Lake Eyre North'];
const lk = read('ne_50m_lakes');
for (const name of lakes) {
  const fs_ = lk.filter(f => f.properties.name === name);
  if (!fs_.length) { console.error('missing lake', name); continue; }
  const n = name === 'Lago Titicaca' ? 'Lake Titicaca' : name === 'Lake Eyre North' ? 'Lake Eyre' : name;
  nature.push({ type: 'Feature', properties: { n, k: 'lake' }, geometry: fs_[0].geometry });
}
// continents for nature: sample points within continent frames
const FR = { af: [-26, -37, 63, 38], eu: [-25, 34, 45, 71], as: [25, -11, 150, 78], na: [-170, 5, -15, 80], sa: [-92, -56, -30, 13], oc: [110, -50, 190, 5] };
const EX = { af: ['Euphrates River', 'Tigris River', 'Arabian Desert (Empty Quarter)', 'Syrian Desert', 'Persian Gulf', 'Gulf of Oman', 'Arabian Sea'],
  as: ['Nile', 'Blue Nile', 'Congo River', 'Nubian Desert', 'Libyan Desert', 'Lake Victoria', 'Lake Tanganyika', 'Lake Turkana', 'Lake Ladoga', 'White Sea', 'Dnieper River', 'Don River', 'Arafura Sea', 'Banda Sea'],
  eu: ['Euphrates River', 'Tigris River'], na: ['Orinoco River'], oc: ['Celebes Sea', 'Java Sea'], sa: ['North Pacific Ocean'] };
function pts(g) { const o = []; const walk = a => typeof a[0] === 'number' ? o.push(a) : a.forEach(walk); walk(g.coordinates); return o; }
for (const f of nature) {
  const p = pts(f.geometry); const cs = [];
  for (const [k, [x0, y0, x1, y1]] of Object.entries(FR)) {
    const inn = p.filter(([x, y]) => { const X = x < x0 ? x + 360 : x; return X >= x0 && X <= x1 && y >= y0 && y <= y1; }).length / p.length;
    if (inn > (f.properties.k === 'ocean' ? 0.08 : 0.45) && !(EX[k] || []).includes(f.properties.n)) cs.push(k);
  }
  f.properties.c = cs.join(' ');
}
let t = server.topology({ countries: { type: 'FeatureCollection', features: feats }, nature: { type: 'FeatureCollection', features: nature } }, 1e5);
t = simp.presimplify(t, simp.sphericalTriangleArea);
t = simp.simplify(t, 1.5e-6);
t = simp.filter(t, simp.filterWeight(t, 1e-9, simp.sphericalRingArea));
t = topo.quantize(t, 5e4); fs.writeFileSync(OUT, JSON.stringify(t));
console.log('countries', feats.length, 'questions', feats.filter(f => f.properties.q).length, 'nature', nature.length, 'bytes', fs.statSync(OUT).size);
for (const k of Object.keys(FR)) console.log(k, 'C', feats.filter(f => f.properties.q && f.properties.c.split(' ').includes(k)).length, 'N', nature.filter(f => f.properties.c.split(' ').includes(k)).map(f => f.properties.n).join(', '));

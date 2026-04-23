// ═══════════════════════════════════════════
//  SolarGuard AI — data.js  (Genişləndirilmiş)
//  AI diaqnostika + maliyyə təhlili + sensor
// ═══════════════════════════════════════════

const ENERGY_PRICE = 0.12;   // AZN/kWh
const IDEAL_EFFICIENCY = 100;

// Format AZN values: 1,234.56 AZN
function fmtAZN(val) {
  return parseFloat(val).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}) + ' AZN';
}

// Engineer assignment pool
const ENGINEERS = {
  electrical:   { name: 'Rəşad Məmmədov', role: 'Elektrik / İnvertor',    contact: '+994 50 123 45 67', avatar: 'RM' },
  physical:     { name: 'Tural Hüseynov',  role: 'Fiziki Zədə / İstilik', contact: '+994 51 234 56 78', avatar: 'TH' },
  cleaning:     { name: 'Robot (Avtomatik)', role: 'Robotic Təmizlik',    contact: '—',                  avatar: '🤖' },
  general:      { name: 'Nicat Əliyev',    role: 'Ümumi Yoxlama',         contact: '+994 55 345 67 89', avatar: 'NƏ' },
  wiring:       { name: 'Kamran Babayev',  role: 'Kabel / Naqil',         contact: '+994 70 456 78 90', avatar: 'KB' }
};

function assignEngineer(p) {
  const topFault = p.faults.length ? p.faults[0].type : null;
  if (!topFault || p.autoResolvable) return ENGINEERS.cleaning;
  if (topFault === 'electric') return ENGINEERS.electrical;
  if (topFault === 'inverter') return ENGINEERS.wiring;
  if (topFault === 'hotspot' || topFault === 'crack') return ENGINEERS.physical;
  if (topFault === 'dust' || topFault === 'shade') return ENGINEERS.cleaning;
  return ENGINEERS.general;
}

// Per-region water tank state — max 10,000 litre (10 ton) each
const WATER_TANKS = {
  baku:        { litres: 7400, max: 10000 },
  ganja:       { litres: 8200, max: 10000 },
  sumgait:     { litres: 5900, max: 10000 },
  lankaran:    { litres: 9100, max: 10000 },
  shaki:       { litres: 6300, max: 10000 },
  mingachevir: { litres: 7700, max: 10000 },
  all:         { litres: 0,    max: 0      }  // aggregate — computed dynamically
};

function getTankForRegion(regionId) {
  if (regionId === 'all') {
    // return aggregate across all real regions
    const keys = Object.keys(WATER_TANKS).filter(k => k !== 'all');
    const totalL = keys.reduce((s,k) => s + WATER_TANKS[k].litres, 0);
    const totalM = keys.reduce((s,k) => s + WATER_TANKS[k].max, 0);
    return { litres: totalL, max: totalM };
  }
  return WATER_TANKS[regionId] || { litres: 7400, max: 10000 };
}

function tankPct(regionId) {
  const t = getTankForRegion(regionId);
  return t.max > 0 ? Math.round((t.litres / t.max) * 100) : 0;
}

function tankLabel(regionId) {
  const t = getTankForRegion(regionId);
  if (regionId === 'all') {
    return `${(t.litres/1000).toFixed(1)}t / ${(t.max/1000).toFixed(0)}t`;
  }
  return `${(t.litres/1000).toFixed(1)}t / ${(t.max/1000).toFixed(0)}t`;
}

const REGIONS = [
  { id: 'all',         name: 'Bütün Regionlar', irradiance: 5.2 },
  { id: 'baku',        name: 'Bakı',            irradiance: 5.4 },
  { id: 'ganja',       name: 'Gəncə',           irradiance: 5.1 },
  { id: 'sumgait',     name: 'Sumqayıt',        irradiance: 5.3 },
  { id: 'lankaran',    name: 'Lənkəran',        irradiance: 4.8 },
  { id: 'shaki',       name: 'Şəki',            irradiance: 4.6 },
  { id: 'mingachevir', name: 'Mingəçevir',      irradiance: 5.0 }
];

const STATUS = {
  clean:   { label: 'Təmiz',   color: 'green',  icon: '✓' },
  dusty:   { label: 'Tozlu',   color: 'yellow', icon: '⚠' },
  problem: { label: 'Problem', color: 'red',    icon: '✗' }
};

const FAULT_TYPES = {
  dust:     { az: 'Toz / Çirklənmə',   icon: '🌫️' },
  crack:    { az: 'Fiziki Zədə / Çat', icon: '🔩' },
  hotspot:  { az: 'İstilik Nöqtəsi',   icon: '🔥' },
  electric: { az: 'Elektrik Problemi', icon: '⚡' },
  shade:    { az: 'Kölgə / Örtük',     icon: '🌑' },
  inverter: { az: 'İnvertor Problemi', icon: '🔌' }
};

const PANELS = [
  // BAKI
  { id:'BK-101', region:'baku', regionName:'Bakı', status:'problem', efficiency:42, lastCheck:'09:14', temp:68, output:1.2, voltage:28.4, current:4.2, area:0.002,
    faultLocation:{row:2,col:3,description:'Sol alt künc — istilik nöqtəsi'},
    faults:[{type:'hotspot',probability:72},{type:'electric',probability:21},{type:'crack',probability:7}],
    soilingPct:18, priority:'HIGH', autoResolvable:false,
    recommendation:'Fiziki baxış + elektrik diaqnostikası tələb olunur. Kamera görüntüsü xətt qırılmasına işarə edir.', financial:null },

  { id:'BK-102', region:'baku', regionName:'Bakı', status:'clean', efficiency:97, lastCheck:'09:15', temp:44, output:4.8, voltage:37.2, current:12.9, area:0.002,
    faultLocation:null, faults:[], soilingPct:2, priority:'LOW', autoResolvable:true,
    recommendation:'Normal işləyir. Növbəti yoxlama: 30 gün sonra.', financial:null },

  { id:'BK-103', region:'baku', regionName:'Bakı', status:'dusty', efficiency:74, lastCheck:'09:16', temp:55, output:3.2, voltage:34.1, current:9.4, area:0.002,
    faultLocation:{row:1,col:5,description:'Üst səthin 60%-i toz örtüyü'},
    faults:[{type:'dust',probability:91},{type:'shade',probability:9}],
    soilingPct:55, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Robotic təmizlik kifayətdir. 1-3 gün ərzində planlaşdırın.', financial:null },

  { id:'BK-104', region:'baku', regionName:'Bakı', status:'clean', efficiency:94, lastCheck:'09:17', temp:46, output:4.6, voltage:36.8, current:12.5, area:0.002,
    faultLocation:null, faults:[], soilingPct:5, priority:'LOW', autoResolvable:true,
    recommendation:'Kiçik toz var, növbəti rutinə daxil et.', financial:null },

  { id:'BK-105', region:'baku', regionName:'Bakı', status:'dusty', efficiency:69, lastCheck:'09:18', temp:58, output:2.9, voltage:32.6, current:8.9, area:0.002,
    faultLocation:{row:3,col:2,description:'Sağ tərəf — quş pisliyindən örtük'},
    faults:[{type:'dust',probability:85},{type:'shade',probability:15}],
    soilingPct:62, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Robotic təmizlik tövsiyə olunur. 24 saat ərzində.', financial:null },

  { id:'BK-106', region:'baku', regionName:'Bakı', status:'problem', efficiency:31, lastCheck:'09:19', temp:72, output:0.8, voltage:22.1, current:3.6, area:0.002,
    faultLocation:{row:4,col:1,description:'Sağ alt — mikro-çat + invertor xətası'},
    faults:[{type:'crack',probability:58},{type:'inverter',probability:34},{type:'hotspot',probability:8}],
    soilingPct:12, priority:'HIGH', autoResolvable:false,
    recommendation:'İnvertor yoxlanılmalı və panel dəyişdirilməsi nəzərə alınmalıdır.', financial:null },

  // GƏNCƏ
  { id:'GN-201', region:'ganja', regionName:'Gəncə', status:'clean', efficiency:96, lastCheck:'09:10', temp:43, output:4.7, voltage:37.0, current:12.7, area:0.002,
    faultLocation:null, faults:[], soilingPct:3, priority:'LOW', autoResolvable:true,
    recommendation:'Normal. Növbəti yoxlama: 30 gün.', financial:null },

  { id:'GN-202', region:'ganja', regionName:'Gəncə', status:'clean', efficiency:99, lastCheck:'09:11', temp:41, output:4.9, voltage:37.8, current:13.0, area:0.002,
    faultLocation:null, faults:[], soilingPct:1, priority:'LOW', autoResolvable:true,
    recommendation:'Mükəmməl vəziyyət.', financial:null },

  { id:'GN-203', region:'ganja', regionName:'Gəncə', status:'dusty', efficiency:71, lastCheck:'09:12', temp:57, output:3.0, voltage:33.4, current:9.0, area:0.002,
    faultLocation:{row:2,col:4,description:'Mərkəz — qum tozu örtüyü'},
    faults:[{type:'dust',probability:94},{type:'shade',probability:6}],
    soilingPct:58, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Robotic avtomatik təmizlik. Qısa müddətdə gəliri bərpa edir.', financial:null },

  { id:'GN-204', region:'ganja', regionName:'Gəncə', status:'problem', efficiency:28, lastCheck:'09:13', temp:75, output:0.6, voltage:19.8, current:3.0, area:0.002,
    faultLocation:{row:1,col:3,description:'Üst sol — ağır istilik nöqtəsi + çat'},
    faults:[{type:'hotspot',probability:65},{type:'crack',probability:28},{type:'electric',probability:7}],
    soilingPct:8, priority:'HIGH', autoResolvable:false,
    recommendation:'Dərhal insan müdaxiləsi. Panel dəyişdirilməsi ehtimal olunur.', financial:null },

  { id:'GN-205', region:'ganja', regionName:'Gəncə', status:'clean', efficiency:93, lastCheck:'09:14', temp:45, output:4.5, voltage:36.4, current:12.4, area:0.002,
    faultLocation:null, faults:[], soilingPct:6, priority:'LOW', autoResolvable:true,
    recommendation:'Yaxşı vəziyyət.', financial:null },

  // SUMQAYIT
  { id:'SQ-301', region:'sumgait', regionName:'Sumqayıt', status:'clean', efficiency:98, lastCheck:'09:05', temp:42, output:4.8, voltage:37.5, current:12.8, area:0.002,
    faultLocation:null, faults:[], soilingPct:2, priority:'LOW', autoResolvable:true,
    recommendation:'Optimal.', financial:null },

  { id:'SQ-302', region:'sumgait', regionName:'Sumqayıt', status:'dusty', efficiency:66, lastCheck:'09:06', temp:60, output:2.7, voltage:31.8, current:8.5, area:0.002,
    faultLocation:{row:3,col:3,description:'Tam səthi — sənaye tozu + duman çökməsi'},
    faults:[{type:'dust',probability:88},{type:'shade',probability:12}],
    soilingPct:68, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Sənaye bölgəsindədir, tez-tez robotic təmizlik lazımdır.', financial:null },

  { id:'SQ-303', region:'sumgait', regionName:'Sumqayıt', status:'dusty', efficiency:72, lastCheck:'09:07', temp:54, output:3.1, voltage:33.8, current:9.2, area:0.002,
    faultLocation:{row:2,col:2,description:'Sol yarısı — kimyəvi toz çöküntüsü'},
    faults:[{type:'dust',probability:79},{type:'electric',probability:21}],
    soilingPct:51, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Kimyəvi toz — xüsusi təmizlik məhlulu tələb oluna bilər.', financial:null },

  { id:'SQ-304', region:'sumgait', regionName:'Sumqayıt', status:'problem', efficiency:35, lastCheck:'09:08', temp:70, output:1.0, voltage:24.5, current:4.1, area:0.002,
    faultLocation:{row:4,col:4,description:'Sağ alt blok — dörd hücrə yanmış'},
    faults:[{type:'electric',probability:71},{type:'hotspot',probability:22},{type:'crack',probability:7}],
    soilingPct:10, priority:'HIGH', autoResolvable:false,
    recommendation:'Elektrik sistemi tam yoxlanılmalıdır. Təhlükəli vəziyyət.', financial:null },

  { id:'SQ-305', region:'sumgait', regionName:'Sumqayıt', status:'clean', efficiency:91, lastCheck:'09:09', temp:47, output:4.4, voltage:36.0, current:12.2, area:0.002,
    faultLocation:null, faults:[], soilingPct:8, priority:'LOW', autoResolvable:true,
    recommendation:'Yaxşı vəziyyət.', financial:null },

  // LƏNKƏRAN
  { id:'LN-401', region:'lankaran', regionName:'Lənkəran', status:'clean', efficiency:95, lastCheck:'08:55', temp:44, output:4.6, voltage:36.7, current:12.5, area:0.002,
    faultLocation:null, faults:[], soilingPct:4, priority:'LOW', autoResolvable:true,
    recommendation:'Normal.', financial:null },

  { id:'LN-402', region:'lankaran', regionName:'Lənkəran', status:'clean', efficiency:92, lastCheck:'08:56', temp:46, output:4.4, voltage:36.2, current:12.2, area:0.002,
    faultLocation:null, faults:[], soilingPct:7, priority:'LOW', autoResolvable:true,
    recommendation:'Kiçik toz — routine.', financial:null },

  { id:'LN-403', region:'lankaran', regionName:'Lənkəran', status:'dusty', efficiency:68, lastCheck:'08:57', temp:59, output:2.8, voltage:32.1, current:8.7, area:0.002,
    faultLocation:{row:1,col:6,description:'Üst sağ — rütubət + yosun izləri'},
    faults:[{type:'dust',probability:76},{type:'shade',probability:24}],
    soilingPct:60, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Rütubətli iqlimdə yosun riskini azaltmaq üçün mütəmadi təmizlik.', financial:null },

  { id:'LN-404', region:'lankaran', regionName:'Lənkəran', status:'clean', efficiency:97, lastCheck:'08:58', temp:43, output:4.7, voltage:37.1, current:12.7, area:0.002,
    faultLocation:null, faults:[], soilingPct:2, priority:'LOW', autoResolvable:true,
    recommendation:'Əla vəziyyət.', financial:null },

  // ŞƏKİ
  { id:'SK-501', region:'shaki', regionName:'Şəki', status:'clean', efficiency:96, lastCheck:'08:45', temp:43, output:4.7, voltage:37.0, current:12.7, area:0.002,
    faultLocation:null, faults:[], soilingPct:3, priority:'LOW', autoResolvable:true,
    recommendation:'Normal.', financial:null },

  { id:'SK-502', region:'shaki', regionName:'Şəki', status:'problem', efficiency:22, lastCheck:'08:46', temp:78, output:0.4, voltage:16.2, current:2.5, area:0.002,
    faultLocation:{row:3,col:5,description:'Tam mərkəz — güclü istilik nöqtəsi, şüşə çatlamış'},
    faults:[{type:'hotspot',probability:81},{type:'crack',probability:19}],
    soilingPct:5, priority:'HIGH', autoResolvable:false,
    recommendation:'Panel dərhal şəbəkədən ayrılmalıdır. Yanğın riski mövcuddur.', financial:null },

  { id:'SK-503', region:'shaki', regionName:'Şəki', status:'dusty', efficiency:75, lastCheck:'08:47', temp:53, output:3.3, voltage:34.5, current:9.6, area:0.002,
    faultLocation:{row:2,col:3,description:'Mərkəz sağ — yarpaq + toz qarışığı'},
    faults:[{type:'dust',probability:90},{type:'shade',probability:10}],
    soilingPct:45, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Robotic təmizlik. Organik maddə var — güclü su rejimi tövsiyə edilir.', financial:null },

  { id:'SK-504', region:'shaki', regionName:'Şəki', status:'clean', efficiency:98, lastCheck:'08:48', temp:42, output:4.8, voltage:37.5, current:12.8, area:0.002,
    faultLocation:null, faults:[], soilingPct:1, priority:'LOW', autoResolvable:true,
    recommendation:'Mükəmməl.', financial:null },

  // MİNGƏÇEVİR
  { id:'MC-601', region:'mingachevir', regionName:'Mingəçevir', status:'clean', efficiency:94, lastCheck:'08:40', temp:45, output:4.5, voltage:36.6, current:12.3, area:0.002,
    faultLocation:null, faults:[], soilingPct:5, priority:'LOW', autoResolvable:true,
    recommendation:'Normal.', financial:null },

  { id:'MC-602', region:'mingachevir', regionName:'Mingəçevir', status:'dusty', efficiency:70, lastCheck:'08:41', temp:56, output:3.0, voltage:33.0, current:9.1, area:0.002,
    faultLocation:{row:1,col:4,description:'Üst sol — sel suyu çöküntüsü'},
    faults:[{type:'dust',probability:83},{type:'shade',probability:17}],
    soilingPct:57, priority:'MEDIUM', autoResolvable:true,
    recommendation:'Su çöküntüsü — yüksək təzyiqli robotic yuma tövsiyə olunur.', financial:null },

  { id:'MC-603', region:'mingachevir', regionName:'Mingəçevir', status:'clean', efficiency:99, lastCheck:'08:42', temp:41, output:4.9, voltage:37.9, current:12.9, area:0.002,
    faultLocation:null, faults:[], soilingPct:1, priority:'LOW', autoResolvable:true,
    recommendation:'Əla.', financial:null },

  { id:'MC-604', region:'mingachevir', regionName:'Mingəçevir', status:'problem', efficiency:38, lastCheck:'08:43', temp:67, output:1.1, voltage:25.8, current:4.3, area:0.002,
    faultLocation:{row:4,col:2,description:'Alt sol — kabel bağlantısı zədəli'},
    faults:[{type:'electric',probability:77},{type:'inverter',probability:18},{type:'hotspot',probability:5}],
    soilingPct:9, priority:'HIGH', autoResolvable:false,
    recommendation:'Elektrik mühəndisi tələb olunur. Kabel dərhal yoxlanılmalıdır.', financial:null }
];

// Maliyyə təhlili hesabla + engineer assign
PANELS.forEach(p => {
  const region   = REGIONS.find(r => r.id === p.region);
  const irr      = region ? region.irradiance : 5.0;
  const idealOut = parseFloat((irr * p.area * 1000).toFixed(2));
  const lossKWh  = parseFloat(Math.max(0, idealOut - p.output).toFixed(2));
  const lossAZN  = parseFloat((lossKWh * ENERGY_PRICE).toFixed(3));
  const recoverKWh = parseFloat((lossKWh * 0.85).toFixed(2));
  const recoverAZN = parseFloat((recoverKWh * ENERGY_PRICE).toFixed(3));
  const cleanCost  = 2.5;
  const roi = recoverAZN > 0 ? Math.round(((recoverAZN - cleanCost) / cleanCost) * 100) : 0;
  p.financial = { idealOut, lossKWh, lossAZN, recoverKWh, recoverAZN, cleanCost, roi,
    paybackDays: recoverAZN > 0 ? Math.ceil(cleanCost / (recoverAZN / 30)) : null };
  p.engineer = assignEngineer(p);
});

function getStats(panels) {
  const total    = panels.length;
  const clean    = panels.filter(p => p.status === 'clean').length;
  const dusty    = panels.filter(p => p.status === 'dusty').length;
  const problem  = panels.filter(p => p.status === 'problem').length;
  const avgEff   = total ? Math.round(panels.reduce((s,p) => s+p.efficiency,0)/total) : 0;
  const totalOut = panels.reduce((s,p) => s+p.output,0).toFixed(1);
  const totalLoss= panels.reduce((s,p) => s+(p.financial?p.financial.lossAZN:0),0).toFixed(2);
  const highPrio = panels.filter(p => p.priority==='HIGH').length;
  return { total, clean, dusty, problem, avgEfficiency:avgEff, totalOutput:totalOut, totalLossAZN:totalLoss, highPriority:highPrio };
}
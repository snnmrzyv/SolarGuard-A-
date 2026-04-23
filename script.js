'use strict';

let selectedRegion = 'all';
let panelStatusFilter = 'all';
let panelSearchQuery = '';
let probRegionFilter = 'all';
let probSearchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  buildRegionModal();
  buildNavRegionTabs();
  buildPanelRegionSelect('panel-region-filter');
  buildPanelRegionSelect('prob-region-filter');
  buildHeroMap();
  updateDashboard();
  renderPanels();
  renderProblems();
  setupEventListeners();
  setupScrollReveal();
  setupNavScroll();
});

// ── MODAL ────────────────────────────────────
function buildRegionModal() {
  const container = document.getElementById('modal-regions');
  REGIONS.forEach(r => {
    const card = document.createElement('div');
    card.className = 'modal-region-card' + (r.id === 'all' ? ' selected' : '');
    card.textContent = r.name;
    card.dataset.id = r.id;
    card.addEventListener('click', () => {
      container.querySelectorAll('.modal-region-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedRegion = r.id;
    });
    container.appendChild(card);
  });
  document.getElementById('modal-confirm').addEventListener('click', () => {
    document.getElementById('region-modal').style.display = 'none';
    syncAll();
  });
}

function updateNavRegion() {
  const r = REGIONS.find(r => r.id === selectedRegion);
  document.getElementById('nav-region-name').textContent = r ? r.name : 'Bütün Regionlar';
}

// ── NAV ──────────────────────────────────────
function buildNavRegionTabs() {
  const container = document.getElementById('region-tabs');
  REGIONS.forEach(r => {
    const btn = document.createElement('button');
    btn.className = 'rtab' + (r.id === 'all' ? ' active' : '');
    btn.textContent = r.name;
    btn.dataset.id = r.id;
    btn.addEventListener('click', () => {
      selectedRegion = r.id;
      container.querySelectorAll('.rtab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncAll();
    });
    container.appendChild(btn);
  });
}

function setupNavScroll() {
  const nav = document.getElementById('navbar');
  window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 50));
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('nav-links').classList.toggle('open');
  });
  document.getElementById('nav-links').querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => document.getElementById('nav-links').classList.remove('open'))
  );
  document.getElementById('nav-region').addEventListener('click', () => {
    document.getElementById('region-modal').style.display = 'flex';
  });
}

function buildPanelRegionSelect(id) {
  const sel = document.getElementById(id);
  sel.innerHTML = '';
  REGIONS.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id; opt.textContent = r.name;
    sel.appendChild(opt);
  });
  sel.value = selectedRegion;
}

function syncAll() {
  updateNavRegion();
  syncRegionUI();
  updateDashboard();
  renderPanels();
  renderProblems();
  buildHeroMap();
}

function syncRegionUI() {
  document.querySelectorAll('.rtab').forEach(b => b.classList.toggle('active', b.dataset.id === selectedRegion));
  ['panel-region-filter','prob-region-filter'].forEach(id => {
    const s = document.getElementById(id); if (s) s.value = selectedRegion;
  });
}

// ── HERO MAP ─────────────────────────────────
function buildHeroMap() {
  const container = document.getElementById('hv-map');
  const filtered = getFiltered();
  container.innerHTML = '';
  const TOTAL = 22;
  for (let i = 0; i < TOTAL; i++) {
    const cell = document.createElement('div');
    if (i < filtered.length) {
      cell.className = 'hv-cell ' + filtered[i].status;
      cell.title = filtered[i].id;
    } else {
      cell.className = 'hv-cell clean';
      cell.style.opacity = '0.18';
    }
    container.appendChild(cell);
  }
  const stats = getStats(filtered);
  animateCounterTo('hs-total', stats.total);
  animateCounterTo('hs-clean', stats.clean);
  animateCounterTo('hs-problem', stats.problem);
  const alertEl = document.getElementById('hv-alert-text');
  if (alertEl) {
    const rName = REGIONS.find(r => r.id === selectedRegion)?.name || 'Bütün Regionlar';
    alertEl.textContent = `${rName} — ${stats.total} panel izlənir`;
  }
  buildPanelTicker(filtered);
}

function buildPanelTicker(panels) {
  const ticker = document.getElementById('hv-panel-ticker');
  if (!ticker) return;
  ticker.innerHTML = '';
  const sorted = [...panels].sort((a,b) => {
    const o={problem:0,dusty:1,clean:2}; return o[a.status]-o[b.status];
  });
  sorted.forEach((p,i) => {
    const row = document.createElement('div');
    row.className = 'hv-ticker-row';
    row.style.animationDelay = `${i*0.05}s`;
    row.innerHTML = `<span class="tk-id">${p.id}</span><span class="tk-reg">📍 ${p.regionName}</span><span class="hv-ticker-badge ${p.status}">${STATUS[p.status].label}</span>`;
    ticker.appendChild(row);
  });
}

// ── DASHBOARD ────────────────────────────────
function updateDashboard() {
  const filtered = getFiltered();
  const stats = getStats(filtered);
  animateCounterTo('sc-total', stats.total);
  animateCounterTo('sc-clean', stats.clean);
  animateCounterTo('sc-dusty', stats.dusty);
  animateCounterTo('sc-problem', stats.problem);
  animateCounterTo('sc-output', parseFloat(stats.totalOutput));
  animateCounterTo('sc-eff', stats.avgEfficiency);
  animateCounterTo('sc-loss', parseFloat(stats.totalLossAZN));
  animateCounterTo('sc-highprio', stats.highPriority);
  document.getElementById('dc-total').textContent = stats.total;
  // Water tank — per region
  const tank = getTankForRegion(selectedRegion);
  const pct = tankPct(selectedRegion);
  const lbl = tankLabel(selectedRegion);
  const tankEl = document.getElementById('sc-tank');
  const tankFill = document.getElementById('tank-mini-fill');
  if (tankEl) tankEl.textContent = lbl;
  if (tankFill) tankFill.style.width = pct + '%';
  drawDonut(stats);
  drawBarChart();
}

// ── DONUT ────────────────────────────────────
function drawDonut(stats) {
  const canvas = document.getElementById('donut-chart'); if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W=canvas.width, H=canvas.height, cx=W/2, cy=H/2, r=65, inner=42;
  ctx.clearRect(0,0,W,H);
  const segments = [
    {val:stats.clean,   color:'#3ddc84', label:'Təmiz'},
    {val:stats.dusty,   color:'#f0b429', label:'Tozlu'},
    {val:stats.problem, color:'#e24b4a', label:'Problem'}
  ];
  const total = stats.total||1;
  let startAngle = -Math.PI/2;
  segments.forEach(seg => {
    const angle = (seg.val/total)*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,startAngle,startAngle+angle);
    ctx.closePath(); ctx.fillStyle=seg.color; ctx.fill();
    startAngle += angle;
  });
  ctx.beginPath(); ctx.arc(cx,cy,inner,0,Math.PI*2);
  ctx.fillStyle='#111f2c'; ctx.fill();
  const legend = document.getElementById('chart-legend');
  legend.innerHTML = '';
  segments.forEach(seg => {
    const item = document.createElement('div'); item.className='cl-item';
    item.innerHTML=`<span class="cl-dot" style="background:${seg.color}"></span>${seg.label}<span class="cl-val">${seg.val}</span>`;
    legend.appendChild(item);
  });
}

// ── BAR CHART ────────────────────────────────
function drawBarChart() {
  const container = document.getElementById('bar-chart'); container.innerHTML='';
  const regionData = REGIONS.filter(r=>r.id!=='all').map(r => {
    const panels = PANELS.filter(p=>p.region===r.id);
    if (!panels.length) return null;
    return {name:r.name, avg:Math.round(panels.reduce((s,p)=>s+p.efficiency,0)/panels.length)};
  }).filter(Boolean);
  const colors=['#3ddc84','#3a9efd','#f0b429','#e24b4a','#22d4c8','#9b7ef8'];
  regionData.forEach((item,i) => {
    const el = document.createElement('div'); el.className='bc-item';
    el.innerHTML=`<div class="bc-header"><span class="bc-name">${item.name}</span><span class="bc-pct">${item.avg}%</span></div><div class="bc-track"><div class="bc-fill" data-w="${item.avg}%" style="background:${colors[i%colors.length]};"></div></div>`;
    container.appendChild(el);
  });
  setTimeout(() => container.querySelectorAll('.bc-fill').forEach(f=>f.style.width=f.getAttribute('data-w')), 120);
}

// ── PANELS GRID ──────────────────────────────
function renderPanels() {
  const grid = document.getElementById('panels-grid');
  const noRes = document.getElementById('no-results');
  const filtered = filterPanels();
  grid.innerHTML='';
  if (!filtered.length) { noRes.classList.remove('hidden'); return; }
  noRes.classList.add('hidden');
  filtered.forEach((p,i) => {
    const card = document.createElement('div');
    card.className=`panel-card ${p.status} reveal`;
    const barColor = p.status==='clean'?'#3ddc84':p.status==='dusty'?'#f0b429':'#e24b4a';
    const prioColor = p.priority==='HIGH'?'#e24b4a':p.priority==='MEDIUM'?'#f0b429':'#3ddc84';
    const autoLabel = p.autoResolvable ? '🤖 Avtomatik' : '👷 İnsan';
    const topFault = p.faults.length ? FAULT_TYPES[p.faults[0].type]?.az || p.faults[0].type : null;

    card.innerHTML=`
      <div class="pc-top">
        <div class="pc-id">${p.id}</div>
        <div class="pc-status-badge ${p.status}">${STATUS[p.status].label}</div>
      </div>
      <div class="pc-region">📍 ${p.regionName}</div>
      ${topFault ? `<div class="pc-fault-tag">⚠ ${topFault}</div>` : ''}
      <div class="pc-eff-row">
        <span class="pc-eff-label">Səmərəlilik</span>
        <span class="pc-eff-val" style="color:${barColor}">${p.efficiency}%</span>
      </div>
      <div class="pc-bar-track"><div class="pc-bar-fill" style="width:${p.efficiency}%;background:${barColor}"></div></div>
      <div class="pc-sensors">
        <span>⚡ ${p.output} kW</span>
        <span>🌡 ${p.temp}°C</span>
        <span>🕐 ${p.lastCheck}</span>
      </div>
      <div class="pc-bottom">
        <span class="pc-prio" style="color:${prioColor}">● ${p.priority}</span>
        <span class="pc-auto">${autoLabel}</span>
      </div>`;
    card.addEventListener('click', () => openPanelModal(p));
    grid.appendChild(card);
  });
  setTimeout(() => grid.querySelectorAll('.reveal').forEach(el=>el.classList.add('visible')), 50);
}

function getFiltered() {
  return selectedRegion==='all' ? PANELS : PANELS.filter(p=>p.region===selectedRegion);
}

function filterPanels() {
  return PANELS.filter(p => {
    const regionOk = selectedRegion==='all'||p.region===selectedRegion;
    const statusOk = panelStatusFilter==='all'||p.status===panelStatusFilter;
    const searchOk = !panelSearchQuery||p.id.toLowerCase().includes(panelSearchQuery)||p.regionName.toLowerCase().includes(panelSearchQuery);
    return regionOk && statusOk && searchOk;
  });
}

// ── PROBLEMS ─────────────────────────────────
function renderProblems() {
  const list = document.getElementById('problems-list');
  list.innerHTML='';
  const problems = PANELS.filter(p => {
    const isProb = p.status==='dusty'||p.status==='problem';
    const regionOk = probRegionFilter==='all'||p.region===probRegionFilter;
    const searchOk = !probSearchQuery||p.id.toLowerCase().includes(probSearchQuery)||p.regionName.toLowerCase().includes(probSearchQuery);
    return isProb && regionOk && searchOk;
  });
  if (!problems.length) { list.innerHTML='<div class="no-results">Nəticə tapılmadı</div>'; return; }

  problems.forEach((p,i) => {
    const item = document.createElement('div');
    item.className=`prob-item ${p.status} reveal`;
    const icon = p.status==='problem'?'🔴':'🟡';
    const actionLabel = p.autoResolvable ? 'Robotu İşə Sal' : 'Texnik Çağır';
    const prioColor = p.priority==='HIGH'?'#e24b4a':p.priority==='MEDIUM'?'#f0b429':'#3ddc84';
    const faultsHtml = p.faults.map(f =>
      `<span class="fault-chip">${FAULT_TYPES[f.type]?.az||f.type} <b>${f.probability}%</b></span>`
    ).join('');
    const locHtml = p.faultLocation
      ? `<div class="prob-location">📌 <span>${p.faultLocation.description}</span></div>`
      : '';

    item.innerHTML=`
      <div class="prob-main">
        <div class="prob-top-row">
          <span class="prob-icon-sm">${icon}</span>
          <span class="prob-id">${p.id}</span>
          <span class="prob-region-name">📍 ${p.regionName}</span>
          <span class="prob-status ${p.status}">${STATUS[p.status].label}</span>
          <span class="prob-prio" style="color:${prioColor}">● ${p.priority}</span>
          <span class="prob-eff">Səm: <b>${p.efficiency}%</b></span>
          <button class="prob-action" data-id="${p.id}">${actionLabel} ${p.autoResolvable ? '🤖' : '👷'}</button>
        </div>
        ${locHtml}
        ${faultsHtml ? `<div class="prob-faults">${faultsHtml}</div>` : ''}
        <div class="prob-financial">
          <span>📉 İtki: <b>${p.financial.lossKWh} kWh/gün</b></span>
          <span>💸 <b>${fmtAZN(p.financial.lossAZN)}/gün</b></span>
          <span>✅ Bərpa: <b>${fmtAZN(p.financial.recoverAZN)}</b></span>
        </div>
        <div class="prob-rec">💡 ${p.recommendation}</div>
      </div>`;

    item.addEventListener('click', e => {
      if (!e.target.classList.contains('prob-action')) openPanelModal(p);
    });
    item.querySelector('.prob-action').addEventListener('click', e => {
      e.stopPropagation(); showRoboticDispatch(p);
    });
    list.appendChild(item);
  });
  setTimeout(() => list.querySelectorAll('.reveal').forEach(el=>el.classList.add('visible')), 50);
}

// ── PANEL MODAL ──────────────────────────────
function openPanelModal(p) {
  const modal   = document.getElementById('panel-modal');
  const content = document.getElementById('panel-modal-content');
  const barColor= p.status==='clean'?'#3ddc84':p.status==='dusty'?'#f0b429':'#e24b4a';
  const prioColor=p.priority==='HIGH'?'#e24b4a':p.priority==='MEDIUM'?'#f0b429':'#3ddc84';
  const actionLabel = p.status==='clean'?'Yaxşı Vəziyyətdədir ✓':p.status==='dusty'?'Robot ilə Təmizlə 🤖':'Robot Göndər 🤖';

  // Engineer card
  const eng = p.engineer;
  const engHtml = p.autoResolvable ? `
    <div class="eng-card auto">
      <div class="eng-avatar">${eng.avatar}</div>
      <div class="eng-info">
        <div class="eng-name">${eng.name}</div>
        <div class="eng-role">${eng.role}</div>
        <div class="eng-status auto">🤖 Avtomatik həll oluna bilər</div>
      </div>
    </div>` : `
    <div class="eng-card manual">
      <div class="eng-avatar human">${eng.avatar}</div>
      <div class="eng-info">
        <div class="eng-name">${eng.name}</div>
        <div class="eng-role">${eng.role}</div>
        <div class="eng-contact">📞 ${eng.contact}</div>
        <div class="eng-status manual">👷 Müdaxilə tələb olunur</div>
      </div>
      <div class="eng-est-time">⏱ 2–4 saat</div>
    </div>`;

  // Xəta ehtimalları
  const faultsRows = p.faults.map(f => {
    const ft = FAULT_TYPES[f.type];
    return `<div class="diag-row">
      <span class="diag-name">${ft?ft.az:f.type}</span>
      <div class="diag-bar-track"><div class="diag-bar-fill" style="width:${f.probability}%;background:${barColor}"></div></div>
      <span class="diag-pct">${f.probability}%</span>
    </div>`;
  }).join('') || '<div class="diag-ok">✓ Xəta aşkarlanmadı</div>';

  // Panel vizual xəritə
  const vizHtml = buildFaultViz(p, barColor);

  // Maliyyə
  const fin = p.financial;
  const regionTank = WATER_TANKS[p.region] || { litres: 7000, max: 10000 };
  const waterUsedL = p.autoResolvable && p.status !== 'clean' ? parseFloat((p.soilingPct * 0.5).toFixed(1)) : 0;
  const tankAfterL = p.autoResolvable && p.status !== 'clean' ? Math.max(0, regionTank.litres - waterUsedL) : regionTank.litres;
  const tankPctNow = Math.round((regionTank.litres / regionTank.max) * 100);
  const tankPctAfter = Math.round((tankAfterL / regionTank.max) * 100);
  const finHtml = `
    <div class="fin-grid">
      <div class="fin-item"><div class="fin-label">İdeal Çıxış</div><div class="fin-val">${fin.idealOut} kW</div></div>
      <div class="fin-item"><div class="fin-label">Faktiki Çıxış</div><div class="fin-val" style="color:${barColor}">${p.output} kW</div></div>
      <div class="fin-item"><div class="fin-label">Enerji İtkisi</div><div class="fin-val red">${fin.lossKWh} kWh/gün</div></div>
      <div class="fin-item"><div class="fin-label">Maliyyə İtkisi</div><div class="fin-val red">${fmtAZN(fin.lossAZN)}/gün</div></div>
      <div class="fin-item"><div class="fin-label">Bərpa Olunan Enerji</div><div class="fin-val green">${fin.recoverKWh} kWh</div></div>
      <div class="fin-item"><div class="fin-label">Bərpa Gəliri</div><div class="fin-val green">${fmtAZN(fin.recoverAZN)}</div></div>
    </div>
    ${p.autoResolvable && p.status !== 'clean' ? `<div class="water-tank-bar">
      <div class="wt-label"><span>💧 ${p.regionName} Su Tankı</span><span>${(regionTank.litres/1000).toFixed(1)}t → ${(tankAfterL/1000).toFixed(1)}t (−${waterUsedL}L) / Max: ${(regionTank.max/1000).toFixed(0)}t</span></div>
      <div class="wt-track">
        <div class="wt-fill" style="width:${tankPctNow}%"></div>
        <div class="wt-used" style="width:${tankPctNow - tankPctAfter}%;left:${tankPctAfter}%"></div>
      </div>
    </div>` : ''}
    <div class="fin-summary">
      Hazırda <b>${p.soilingPct}%</b> çirklənmə səbəbindən gündəlik <b>${fin.lossKWh} kWh</b> itirilir.
      Bu isə təxminən <b>${fmtAZN(fin.lossAZN)}</b> maliyyə itkisidir.
      ${p.status!=='clean'?`Təmizlik <b>${fin.recoverKWh} kWh</b> bərpa edər və <b>${fmtAZN(fin.recoverAZN)}</b> əlavə gəlir yaradar.`:''}
    </div>`;

  const autoText = p.autoResolvable ? '🤖 Avtomatik həll oluna bilər' : '👷 İnsan müdaxiləsi tələb olunur';

  content.innerHTML = `
    <div class="panel-detail">
      <div class="pd-header">
        <div>
          <h3>${p.id}</h3>
          <div class="pd-region">📍 ${p.regionName}</div>
        </div>
        <div class="pd-badges">
          <span class="pc-status-badge ${p.status}">${STATUS[p.status].label}</span>
          <span class="pd-prio-badge" style="background:${prioColor}22;color:${prioColor};border:1px solid ${prioColor}44">● ${p.priority}</span>
          <span class="pd-auto-badge">${autoText}</span>
        </div>
      </div>

      <div class="pd-grid">
        <div class="pd-item"><div class="label">Səmərəlilik</div><div class="val" style="color:${barColor}">${p.efficiency}%</div></div>
        <div class="pd-item"><div class="label">Enerji Çıxışı</div><div class="val blue">${p.output} kW</div></div>
        <div class="pd-item"><div class="label">Temperatur</div><div class="val">${p.temp}°C</div></div>
        <div class="pd-item"><div class="label">Gərginlik</div><div class="val">${p.voltage} V</div></div>
        <div class="pd-item"><div class="label">Cərəyan</div><div class="val">${p.current} A</div></div>
        <div class="pd-item"><div class="label">Son Yoxlama</div><div class="val">${p.lastCheck}</div></div>
      </div>

      <div class="pd-eff-section">
        <div class="label">Səmərəlilik Göstəricisi (${p.soilingPct}% çirklənmə)</div>
        <div class="pd-eff-bar"><div class="pd-eff-fill" style="width:${p.efficiency}%;background:${barColor}"></div></div>
      </div>

      <div class="pd-section-title">👤 Məsul Mütəxəssis</div>
      ${engHtml}

      ${p.faultLocation ? `
      <div class="pd-section-title">📌 Xətanın Yeri</div>
      <div class="fault-location-box">
        <span class="fl-icon">🗺️</span>
        <div>
          <div class="fl-coord">Sıra ${p.faultLocation.row}, Sütun ${p.faultLocation.col}</div>
          <div class="fl-desc">${p.faultLocation.description}</div>
        </div>
      </div>
      ${vizHtml}
      ` : ''}

      <div class="pd-section-title">🤖 AI Diaqnostika</div>
      <div class="diag-list">${faultsRows}</div>

      <div class="pd-section-title">💰 Maliyyə Təhlili</div>
      ${finHtml}

      <div class="pd-section-title">💡 Tövsiyə</div>
      <div class="pd-rec">${p.recommendation}</div>

      <button class="pd-action-btn" onclick="handlePanelAction('${p.id}','${p.status}')">${actionLabel}</button>
    </div>`;

  modal.classList.remove('hidden');
  // Animate diag bars
  setTimeout(() => content.querySelectorAll('.diag-bar-fill').forEach(f => f.style.width=f.style.width), 80);
}

// Panel vizual xəritəsi (6×6 grid, xəta hücrəsi işarələnir)
function buildFaultViz(p, color) {
  if (!p.faultLocation) return '';
  const rows=6, cols=6;
  let cells='';
  for (let r=1;r<=rows;r++) {
    for (let c=1;c<=cols;c++) {
      const isFault = r===p.faultLocation.row && c===p.faultLocation.col;
      cells+=`<div class="fv-cell ${isFault?'fv-fault':p.status==='clean'?'fv-clean':'fv-ok'}" title="${isFault?p.faultLocation.description:''}"></div>`;
    }
  }
  return `<div class="fault-viz-wrap">
    <div class="fv-label">Panel Xəritəsi — <span style="color:${color}">● xəta nöqtəsi</span></div>
    <div class="fault-viz-grid">${cells}</div>
  </div>`;
}

window.handlePanelAction = function(id, status) {
  const p = PANELS.find(x=>x.id===id);
  if (status==='clean') { alert(`✓ ${id} paneli yaxşı vəziyyətdədir.`); }
  else showRoboticDispatch(p);
};

function showRoboticDispatch(p) {
  document.getElementById('panel-modal').classList.add('hidden');
  const loc = p.faultLocation ? `\nXəta yeri: ${p.faultLocation.description}` : '';
  const waterEst = parseFloat((p.soilingPct * 0.5).toFixed(1));
  const regionTank = WATER_TANKS[p.region] || { litres: 7000, max: 10000 };
  const tankAfterL = Math.max(0, regionTank.litres - waterEst);
  if (p.autoResolvable) {
    WATER_TANKS[p.region].litres = tankAfterL;
    alert(`🤖 Robotic sistem ${p.id} panelinə göndərildi!\n\nRegion: ${p.regionName}\nSəmərəlilik: ${p.efficiency}%${loc}\nGündəlik itki: ${fmtAZN(p.financial.lossAZN)}\nİstifadə olunacaq su: ~${waterEst} litr\n${p.regionName} tankı: ${(regionTank.litres/1000).toFixed(1)}t → ${(tankAfterL/1000).toFixed(1)}t / 10t\n\nTəxmini bitirmə vaxtı: 3–5 dəqiqə`);
    updateDashboard();
  } else {
    const eng = p.engineer;
    alert(`👷 Texnik sorğu göndərildi!\n\nPanel: ${p.id} | Region: ${p.regionName}${loc}\nMəsul: ${eng.name}\nVəzifə: ${eng.role}\nƏlaqə: ${eng.contact}\nTəxmini bərpa vaxtı: 2–4 saat`);
  }
}

document.getElementById('panel-modal-close').addEventListener('click', () => {
  document.getElementById('panel-modal').classList.add('hidden');
});
document.getElementById('panel-modal').addEventListener('click', e => {
  if (e.target===e.currentTarget) document.getElementById('panel-modal').classList.add('hidden');
});

// ── EVENTS ───────────────────────────────────
function setupEventListeners() {
  document.getElementById('panel-search').addEventListener('input', e => {
    panelSearchQuery = e.target.value.toLowerCase().trim(); renderPanels();
  });
  document.getElementById('status-tabs').querySelectorAll('.ftab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('status-tabs').querySelectorAll('.ftab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active'); panelStatusFilter=btn.dataset.status; renderPanels();
    });
  });
  document.getElementById('panel-region-filter').addEventListener('change', e => {
    selectedRegion=e.target.value; syncAll();
  });
  document.getElementById('prob-search').addEventListener('input', e => {
    probSearchQuery=e.target.value.toLowerCase().trim(); renderProblems();
  });
  document.getElementById('prob-region-filter').addEventListener('change', e => {
    probRegionFilter=e.target.value; renderProblems();
  });
  document.getElementById('hero-demo-btn').addEventListener('click', () => {
    document.getElementById('dashboard').scrollIntoView({behavior:'smooth'});
  });
}

// ── SCROLL REVEAL ────────────────────────────
function setupScrollReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, {threshold:0.08});
  document.querySelectorAll('.section-head,.stat-card,.step-card,.step-complete').forEach(el => {
    el.classList.add('reveal'); observer.observe(el);
  });
}

// ── COUNTER ──────────────────────────────────
function animateCounterTo(id, target) {
  const el=document.getElementById(id); if (!el) return;
  const isFloat=!Number.isInteger(target);
  let cur=0; const steps=40; const inc=target/steps; let cnt=0;
  clearInterval(el._t);
  el._t=setInterval(()=>{
    cnt++; cur+=inc;
    if(cnt>=steps){cur=target;clearInterval(el._t);}
    el.textContent=isFloat?cur.toFixed(1):Math.round(cur);
  },900/steps);
}
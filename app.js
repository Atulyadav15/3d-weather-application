'use strict';

/* ─────────────────────────────────────────────────────
   WEATHER CODE MAP
   ───────────────────────────────────────────────────── */
const WMO = {
  0:  ['Clear Sky','01'],  1:  ['Mainly Clear','02'],
  2:  ['Partly Cloudy','03'], 3: ['Overcast','04'],
  45: ['Fog','50'],        48: ['Icy Fog','50'],
  51: ['Light Drizzle','09'], 53: ['Drizzle','09'], 55: ['Heavy Drizzle','09'],
  61: ['Slight Rain','10'],   63: ['Rain','10'],    65: ['Heavy Rain','10'],
  71: ['Slight Snow','13'],   73: ['Snow','13'],    75: ['Heavy Snow','13'],
  77: ['Snow Grains','13'],
  80: ['Rain Showers','09'],  81: ['Showers','09'], 82: ['Violent Showers','09'],
  85: ['Snow Showers','13'],  86: ['Heavy Snow Showers','13'],
  95: ['Thunderstorm','11'],  96: ['Thunderstorm w/ Hail','11'], 99: ['Severe Thunderstorm','11'],
};

const ALERTS = {
  65:'⚠️ Heavy rain expected. Carry an umbrella.',
  75:'⚠️ Heavy snowfall warning. Drive with caution.',
  82:'⚠️ Violent rain showers. Avoid outdoor activities.',
  86:'⚠️ Heavy snow showers. Roads may be slippery.',
  95:'⚠️ Thunderstorm alert. Stay indoors.',
  96:'⚠️ Thunderstorm with hail. Stay indoors.',
  99:'⚠️ Severe thunderstorm with heavy hail.',
};

function wxType(code) {
  if ([0,1].includes(code))                         return 'clear';
  if ([2,3].includes(code))                         return 'cloud';
  if ([45,48].includes(code))                       return 'fog';
  if ([51,53,55,61,63,80,81].includes(code))        return 'rain';
  if ([65,82].includes(code))                       return 'heavyrain';
  if ([71,73,77,85].includes(code))                 return 'snow';
  if ([75,86].includes(code))                       return 'heavysnow';
  if ([95,96,99].includes(code))                    return 'storm';
  return 'clear';
}

/* ─────────────────────────────────────────────────────
   HELPERS & SECURITY
   ───────────────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');

function iconUrl(code, isDay = 1) {
  const [, ic] = WMO[code] ?? ['?','01'];
  return `https://openweathermap.org/img/wn/${ic}${isDay?'d':'n'}@2x.png`;
}

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function debounce(fn, ms) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* ─────────────────────────────────────────────────────
   WEATHER FX CANVAS OVERLAY
   ───────────────────────────────────────────────────── */
const fx = $('fx-canvas'), fxc = fx.getContext('2d');
let fxType = 'clear', fxParticles = [], fxRunning = false, lightningTimer = 0, lightningAlpha = 0;

function resizeFX() { fx.width = innerWidth; fx.height = innerHeight; }

const makeRain = h => ({
  x: Math.random() * fx.width, y: -20,
  len: h ? (18 + Math.random() * 22) : (10 + Math.random() * 14),
  speed: h ? (18 + Math.random() * 12) : (10 + Math.random() * 8),
  angle: h ? 0.3 : 0.18, alpha: 0.35 + Math.random() * 0.35
});
const makeSnow = () => ({
  x: Math.random() * fx.width, y: -10,
  r: 2 + Math.random() * 4, speed: 0.8 + Math.random() * 1.6,
  drift: (Math.random() - 0.5) * 0.6, alpha: 0.5 + Math.random() * 0.4, wobble: Math.random() * Math.PI * 2
});
const makeWind = () => ({
  x: -200, y: Math.random() * fx.height,
  len: 60 + Math.random() * 120, speed: 6 + Math.random() * 8,
  alpha: 0.08 + Math.random() * 0.12, vy: (Math.random() - 0.5) * 0.8
});
const makeFog  = () => ({
  x: Math.random() * fx.width, y: Math.random() * fx.height,
  r: 80 + Math.random() * 160, speed: 0.15 + Math.random() * 0.25, alpha: 0.02 + Math.random() * 0.04
});

function spawnFX(type, n) {
  for (let i = 0; i < n; i++) {
    if (type === 'rain' || type === 'heavyrain') fxParticles.push(makeRain(type === 'heavyrain'));
    else if (type === 'snow' || type === 'heavysnow') fxParticles.push(makeSnow());
    else if (type === 'cloud' || type === 'storm') fxParticles.push(makeWind());
    else if (type === 'fog') fxParticles.push(makeFog());
  }
}

function drawFX() {
  fxc.clearRect(0, 0, fx.width, fx.height);
  if (fxType === 'storm') {
    lightningTimer -= 1/60;
    if (lightningTimer <= 0) { lightningTimer = 2 + Math.random() * 4; lightningAlpha = 1; drawLightning(); }
    if (lightningAlpha > 0) { fxc.fillStyle = `rgba(200,180,255,${lightningAlpha * 0.08})`; fxc.fillRect(0, 0, fx.width, fx.height); lightningAlpha -= 0.04; }
  }
  fxParticles.forEach((p, i) => {
    if (fxType === 'rain' || fxType === 'heavyrain') {
      fxc.save(); fxc.globalAlpha = p.alpha; fxc.strokeStyle = '#a0c8f0'; fxc.lineWidth = fxType === 'heavyrain' ? 1.5 : 1;
      fxc.beginPath(); fxc.moveTo(p.x, p.y); fxc.lineTo(p.x + p.len * p.angle, p.y + p.len); fxc.stroke(); fxc.restore();
      p.x += p.speed * p.angle; p.y += p.speed;
      if (p.y > fx.height + 20) fxParticles[i] = makeRain(fxType === 'heavyrain');
    } else if (fxType === 'snow' || fxType === 'heavysnow') {
      p.wobble += 0.02; p.x += p.drift + Math.sin(p.wobble) * 0.4; p.y += p.speed;
      fxc.save(); fxc.globalAlpha = p.alpha; fxc.fillStyle = '#ddeeff';
      fxc.beginPath(); fxc.arc(p.x, p.y, p.r, 0, Math.PI * 2); fxc.fill(); fxc.restore();
      if (p.y > fx.height + 10) fxParticles[i] = makeSnow();
    } else if (fxType === 'cloud' || fxType === 'storm') {
      p.x += p.speed; p.y += p.vy;
      fxc.save(); fxc.globalAlpha = p.alpha; fxc.strokeStyle = '#ffffff'; fxc.lineWidth = 1;
      fxc.beginPath(); fxc.moveTo(p.x, p.y); fxc.lineTo(p.x + p.len, p.y); fxc.stroke(); fxc.restore();
      if (p.x > fx.width + 200) fxParticles[i] = makeWind();
    } else if (fxType === 'fog') {
      p.x += p.speed;
      fxc.save(); fxc.globalAlpha = p.alpha;
      const rg = fxc.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      rg.addColorStop(0, 'rgba(180,190,210,1)'); rg.addColorStop(1, 'transparent');
      fxc.fillStyle = rg; fxc.beginPath(); fxc.arc(p.x, p.y, p.r, 0, Math.PI * 2); fxc.fill(); fxc.restore();
      if (p.x > fx.width + p.r) fxParticles[i] = makeFog();
    }
  });
  if (fxRunning) requestAnimationFrame(drawFX);
}

function drawLightning() {
  const sx = fx.width * 0.2 + Math.random() * fx.width * 0.6;
  fxc.save(); fxc.strokeStyle = `rgba(220,200,255,${0.7 + Math.random() * 0.3})`;
  fxc.lineWidth = 1.5 + Math.random() * 1.5; fxc.shadowColor = '#c8b4ff'; fxc.shadowBlur = 12;
  fxc.beginPath(); fxc.moveTo(sx, 0);
  let cx = sx, cy = 0;
  while (cy < fx.height * 0.7) { cx += (Math.random() - 0.5) * 60; cy += 30 + Math.random() * 40; fxc.lineTo(cx, cy); }
  fxc.stroke(); fxc.restore();
}

function setFX(code) {
  const type = wxType(code);
  fxType = type; fxParticles = []; fxRunning = false;
  if (type === 'clear') { fxc.clearRect(0, 0, fx.width, fx.height); return; }
  fxRunning = true;
  spawnFX(type, { rain: 80, heavyrain: 140, snow: 60, heavysnow: 100, cloud: 30, fog: 12, storm: 50 }[type] ?? 40);
  requestAnimationFrame(drawFX);
}

/* ─────────────────────────────────────────────────────
   3D GLOBE INITIALIZATION (Globe.gl)
   ───────────────────────────────────────────────────── */
let myGlobe;
let activeMarkers = []; // holds { lat, lng, name, type: 'current'|'favorite' }
let currentSelectedCoords = null; // keeps track of loaded lat, lon

function initGlobe() {
  myGlobe = Globe()(document.getElementById('globe-container'))
    .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-night.jpg')
    .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
    .showAtmosphere(true)
    .atmosphereColor('#58a6ff')
    .atmosphereAltitude(0.12)
    .onGlobeClick(({ lat, lng }) => {
      // Rotate camera smoothly to focus on clicked point
      myGlobe.pointOfView({ lat, lng, altitude: 1.6 }, 1000);
      loadWeather(lat, lng);
    });

  // Customize control speeds & enable damping
  const controls = myGlobe.controls();
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.45;
  controls.minDistance = 110;
  controls.maxDistance = 420;

  // Pause rotation on user drag, resume after 10s
  let rotateTimeout;
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    clearTimeout(rotateTimeout);
  });
  controls.addEventListener('end', () => {
    clearTimeout(rotateTimeout);
    rotateTimeout = setTimeout(() => {
      // Don't auto-rotate if user is actively studying a dashboard
      if ($('weather-panel').classList.contains('hidden')) {
        controls.autoRotate = true;
      }
    }, 10000);
  });

  // Center on New Delhi initially
  myGlobe.pointOfView({ lat: 28.6139, lng: 77.2090, altitude: 2.2 });
}

function updateGlobeLabels() {
  // Combine custom user favorites and the current search target
  const labels = [...activeMarkers];
  
  // Render labels on the globe
  myGlobe
    .labelsData(labels)
    .labelLat(d => d.lat)
    .labelLng(d => d.lng)
    .labelText(d => d.name)
    .labelSize(d => d.type === 'current' ? 1.6 : 1.2)
    .labelDotRadius(d => d.type === 'current' ? 0.6 : 0.4)
    .labelColor(d => d.type === 'current' ? '#ef4444' : '#a78bfa')
    .labelResolution(2);
}

/* ─────────────────────────────────────────────────────
   AUTOCOMPLETE SEARCH (Nominatim)
   ───────────────────────────────────────────────────── */
const cityInput = $('city-input');
const sugBox    = $('suggestions');
let sugItems    = [];
let sugActive   = -1;
let sugAbort    = null;

function showSuggestions() { sugBox.classList.remove('hidden'); }
function closeSuggestions() { sugBox.classList.add('hidden'); sugBox.innerHTML = ''; sugItems = []; sugActive = -1; }

function renderSuggestions(results) {
  if (!results.length) { closeSuggestions(); return; }
  sugItems  = results;
  sugActive = -1;

  sugBox.innerHTML = results.map((r, i) => `
    <li role="option" data-idx="${i}">
      <span class="sug-main">${esc(r.name)}</span>
      <span class="sug-sub">${esc(r.display)}</span>
    </li>`).join('');

  showSuggestions();

  sugBox.querySelectorAll('li').forEach(li => {
    li.addEventListener('pointerdown', e => {
      e.preventDefault();
      pickSuggestion(sugItems[+li.dataset.idx]);
    });
  });
}

function setActiveSuggestion(idx) {
  const lis = sugBox.querySelectorAll('li');
  lis.forEach(l => l.classList.remove('active'));
  if (idx >= 0 && idx < lis.length) { lis[idx].classList.add('active'); sugActive = idx; }
  else sugActive = -1;
}

async function fetchSuggestions(q) {
  if (sugAbort) sugAbort.abort();
  sugAbort = new AbortController();

  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' }, signal: sugAbort.signal }
    );
    const data = await r.json();
    renderSuggestions(data.map(d => ({
      name:    d.display_name.split(',')[0].trim(),
      display: d.display_name.split(',').slice(1, 3).join(',').trim(),
      lat: +d.lat, lon: +d.lon,
    })));
  } catch (e) {
    if (e.name !== 'AbortError') closeSuggestions();
  }
}

const debouncedFetch = debounce(fetchSuggestions, 300);

cityInput.addEventListener('input', () => {
  const val = cityInput.value.trim();
  if (val.length < 2) { closeSuggestions(); return; }
  debouncedFetch(val);
});

cityInput.addEventListener('keydown', e => {
  const lis = sugBox.querySelectorAll('li');
  if (e.key === 'ArrowDown') {
    e.preventDefault(); setActiveSuggestion(Math.min(sugActive + 1, lis.length - 1));
  } else if (e.key === 'ArrowUp') {
    e.preventDefault(); setActiveSuggestion(Math.max(sugActive - 1, 0));
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (sugActive >= 0 && sugItems[sugActive]) pickSuggestion(sugItems[sugActive]);
    else triggerSearch();
  } else if (e.key === 'Escape') {
    closeSuggestions();
  }
});

document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.search-wrap')) closeSuggestions();
});

function pickSuggestion(item) {
  cityInput.value = item.name;
  closeSuggestions();
  cityInput.blur();
  
  // Fly globe camera to city
  myGlobe.pointOfView({ lat: item.lat, lng: item.lon, altitude: 1.5 }, 1200);
  loadWeather(item.lat, item.lon, { city: item.name, country: '' });
}

async function triggerSearch() {
  const q = cityInput.value.trim();
  if (!q) return;
  closeSuggestions();
  show('loader');
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`, { headers: { 'Accept-Language': 'en' } });
    const data = await r.json();
    if (!data.length) throw new Error(`Location "${q}" not found.`);
    const item = data[0];
    const lat = +item.lat, lon = +item.lon;
    const name = item.display_name.split(',')[0];
    
    myGlobe.pointOfView({ lat, lng: lon, altitude: 1.5 }, 1200);
    loadWeather(lat, lon, { city: name, country: '' });
  } catch (err) {
    hide('loader');
    $('error-msg').textContent = err.message;
    show('error-msg');
    setTimeout(() => hide('error-msg'), 5000);
  }
}

$('search-btn').addEventListener('click', triggerSearch);

/* ─────────────────────────────────────────────────────
   WEATHER DATA FETCHING (Open-Meteo with past_days)
   ───────────────────────────────────────────────────── */
function getWindDirection(deg) {
  if (deg === null || deg === undefined) return '';
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((deg % 360) / 22.5) % 16;
  return directions[idx];
}

function formatTimeStr(isoStr) {
  if (!isoStr) return '--:--';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,uv_index,is_day`
    + `&hourly=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,surface_pressure`
    + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,wind_speed_10m_max,wind_direction_10m_dominant,sunrise,sunset`
    + `&timezone=auto&past_days=7&forecast_days=7`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Failed to retrieve weather details.');
  return r.json();
}

async function fetchReverseGeocode(lat, lon) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, { headers: { 'Accept-Language': 'en' } });
    const d = await r.json();
    const city = d.address.city || d.address.town || d.address.village || d.address.county || d.address.state || 'Selected Point';
    const country = d.address.country_code?.toUpperCase() ?? '';
    return { city, country };
  } catch (e) {
    return { city: 'Custom Point', country: '' };
  }
}

async function loadWeather(lat, lon, locationDetails = null) {
  show('loader');
  hide('error-msg');
  
  try {
    // Disable globe auto rotation while examining weather
    myGlobe.controls().autoRotate = false;

    const locPromise = locationDetails ? Promise.resolve(locationDetails) : fetchReverseGeocode(lat, lon);
    const [weatherData, resolvedLoc] = await Promise.all([
      fetchWeather(lat, lon),
      locPromise
    ]);

    currentSelectedCoords = { lat, lon, name: resolvedLoc.city, country: resolvedLoc.country };
    
    // Add current search marker
    const oldFavs = activeMarkers.filter(m => m.type === 'favorite');
    activeMarkers = [...oldFavs, { lat, lng: lon, name: resolvedLoc.city, type: 'current' }];
    updateGlobeLabels();

    renderWeatherDashboard(weatherData, resolvedLoc);
    hide('loader');
  } catch (err) {
    hide('loader');
    $('error-msg').textContent = err.message || 'Something went wrong.';
    show('error-msg');
    setTimeout(() => hide('error-msg'), 6000);
  }
}

/* ─────────────────────────────────────────────────────
   WEATHER DASHBOARD RENDERING
   ───────────────────────────────────────────────────── */
let tempChartInstance = null;

function renderWeatherDashboard(data, loc) {
  const current = data.current;
  const daily = data.daily;
  const wmo = WMO[current.weather_code] ?? ['Unknown', '01'];

  // Update panels info
  $('panel-city-name').textContent = loc.city;
  $('panel-country-badge').textContent = loc.country || 'WW';
  $('panel-temp').textContent = `${Math.round(current.temperature_2m)}°C`;
  $('panel-desc').textContent = wmo[0];
  $('panel-feels-like').textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;
  $('panel-icon').src = iconUrl(current.weather_code, current.is_day);
  
  // Time label
  $('panel-time-label').textContent = new Date().toLocaleString('en-US', {
    weekday: 'long', hour: '2-digit', minute: '2-digit'
  });


  // Current stats boxes
  $('stat-humidity').textContent = `${current.relative_humidity_2m}%`;
  
  const windDirStr = getWindDirection(current.wind_direction_10m);
  $('stat-wind').textContent = `${Math.round(current.wind_speed_10m)} km/h ${windDirStr}`;
  $('stat-uv').textContent = current.uv_index !== null ? Math.round(current.uv_index) : 'N/A';
  
  // Find current index in hourly data to extract pressure (today is at index past_days*24)
  const hourlyIdx = 7 * 24; // 7 days of past data before today
  const pressureVal = data.hourly.surface_pressure[hourlyIdx] || 1013;
  $('stat-pressure').textContent = `${Math.round(pressureVal)} hPa`;

  // New detailed stats boxes
  const precToday = daily.precipitation_sum[7] !== undefined ? daily.precipitation_sum[7] : 0;
  $('stat-rain').textContent = `${precToday.toFixed(1)} mm`;
  $('stat-sunrise').textContent = formatTimeStr(daily.sunrise[7]);
  $('stat-sunset').textContent = formatTimeStr(daily.sunset[7]);

  const peakWindSpeed = daily.wind_speed_10m_max[7] !== undefined ? Math.round(daily.wind_speed_10m_max[7]) : '--';
  const peakWindDir = getWindDirection(daily.wind_direction_10m_dominant[7]);
  $('stat-peak-wind').textContent = `${peakWindSpeed} km/h ${peakWindDir}`;

  // Draw Pressure Trend Gauge
  drawPressureGauge(pressureVal);

  // Render Trends Chart
  renderTrendsChart(daily);

  // Render Past Weather (first 7 items in daily arrays: 0 to 6)
  renderPastWeatherList(daily);

  // Render Forecast Weather (next 7 items in daily arrays: 7 to 13)
  renderForecastWeatherList(daily);

  // Update Favorite button active status
  updateFavoriteHeartState();

  // Trigger screen overlays particles
  setFX(current.weather_code);

  // Reveal panel
  $('weather-panel').classList.remove('hidden');
}

/* Tab Switching logic */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    $(`tab-${btn.dataset.tab}`).classList.add('active');

    // Trigger chart resize helper if tab is trends
    if (btn.dataset.tab === 'trends' && tempChartInstance) {
      setTimeout(() => tempChartInstance.resize(), 50);
    }
  });
});

$('panel-close-btn').addEventListener('click', () => {
  $('weather-panel').classList.add('hidden');
  setFX(0); // clear particles
  // Resume auto rotate
  myGlobe.controls().autoRotate = true;
});

/* Gauge Painter */
function drawPressureGauge(hpa) {
  const c = $('pressure-gauge'), ctx = c.getContext('2d');
  const W = c.width, H = c.height, cx = W / 2, cy = H - 8, r = 64;
  const pct = Math.max(0, Math.min(1, (hpa - 960) / 80)); // scale from 960 to 1040 hPa
  const angle = Math.PI + pct * Math.PI;

  ctx.clearRect(0, 0, W, H);
  
  // Background track
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Active track
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#58a6ff');
  grad.addColorStop(0.5, '#58e6a0');
  grad.addColorStop(1, '#a78bfa');
  
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, angle);
  ctx.strokeStyle = grad;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Needle
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r - 10, 0);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // Center pin
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();

  // Status text updates
  let statusText = 'Normal';
  let descText = 'Stable atmospheric conditions.';
  if (hpa > 1022) { statusText = 'High Pressure'; descText = 'Clear skies, calm winds.'; }
  else if (hpa < 1009) { statusText = 'Low Pressure'; descText = 'Cloudy with rain chances.'; }

  $('gauge-status').textContent = statusText;
  $('gauge-status').style.color = hpa < 1009 ? '#f87171' : (hpa > 1022 ? '#a78bfa' : '#58e6a0');
  $('gauge-details').textContent = `${Math.round(hpa)} hPa · ${descText}`;
}

/* Trends Chart Renderer (Chart.js) */
function renderTrendsChart(daily) {
  const ctx = document.getElementById('temp-trend-chart').getContext('2d');
  if (tempChartInstance) {
    tempChartInstance.destroy();
  }

  const labels = daily.time.map((t, idx) => {
    const d = new Date(t);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();
    const formatted = `${dayName} ${dayNum}`;
    if (idx === 7) return 'Today';
    return formatted;
  });

  const maxTemps = daily.temperature_2m_max;
  const minTemps = daily.temperature_2m_min;

  const maxGradient = ctx.createLinearGradient(0, 0, 0, 160);
  maxGradient.addColorStop(0, 'rgba(248, 113, 113, 0.25)');
  maxGradient.addColorStop(1, 'transparent');

  const minGradient = ctx.createLinearGradient(0, 0, 0, 160);
  minGradient.addColorStop(0, 'rgba(96, 165, 250, 0.25)');
  minGradient.addColorStop(1, 'transparent');

  tempChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Max',
          data: maxTemps,
          borderColor: '#f87171',
          backgroundColor: maxGradient,
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: (context) => context.dataIndex === 7 ? '#ef4444' : '#f87171',
          pointBorderColor: (context) => context.dataIndex === 7 ? '#fff' : '#f87171',
          pointRadius: (context) => context.dataIndex === 7 ? 6 : 3,
        },
        {
          label: 'Min',
          data: minTemps,
          borderColor: '#60a5fa',
          backgroundColor: minGradient,
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: (context) => context.dataIndex === 7 ? '#3b82f6' : '#60a5fa',
          pointBorderColor: (context) => context.dataIndex === 7 ? '#fff' : '#60a5fa',
          pointRadius: (context) => context.dataIndex === 7 ? 6 : 3,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: {
            color: 'rgba(255, 255, 255, 0.65)',
            boxWidth: 8,
            boxHeight: 8,
            font: { family: 'Outfit', size: 9, weight: 600 }
          }
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          callbacks: {
            title: (context) => {
              const idx = context[0].dataIndex;
              if (idx < 7) return `Past Weather (${context[0].label})`;
              if (idx === 7) return `Today (${context[0].label})`;
              return `Forecast (${context[0].label})`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: (context) => context.index === 7 ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.04)',
            lineWidth: (context) => context.index === 7 ? 2 : 1
          },
          ticks: {
            color: 'rgba(255, 255, 255, 0.5)',
            font: { family: 'Outfit', size: 8 }
          }
        },
        y: {
          grid: { color: 'rgba(255, 255, 255, 0.04)' },
          ticks: {
            color: 'rgba(255, 255, 255, 0.5)',
            font: { family: 'Outfit', size: 8 }
          }
        }
      }
    }
  });
}

/* Past Weather List population */
function renderPastWeatherList(daily) {
  const container = $('past-weather-list');
  container.innerHTML = '';

  // indices 0 to 6 are past weather
  for (let i = 6; i >= 0; i--) { // render in reverse order: yesterday first
    const dateStr = daily.time[i];
    const code = daily.weather_code[i];
    const wmo = WMO[code] ?? ['Unknown', '01'];
    const maxT = Math.round(daily.temperature_2m_max[i]);
    const minT = Math.round(daily.temperature_2m_min[i]);
    const dayLabel = new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    const prec = daily.precipitation_sum[i] !== undefined ? daily.precipitation_sum[i].toFixed(1) : '0.0';
    const uv = daily.uv_index_max[i] !== null && daily.uv_index_max[i] !== undefined ? Math.round(daily.uv_index_max[i]) : 'N/A';
    const windSpeed = daily.wind_speed_10m_max[i] !== undefined ? Math.round(daily.wind_speed_10m_max[i]) : '--';
    const windDir = getWindDirection(daily.wind_direction_10m_dominant[i]);
    const sunrise = formatTimeStr(daily.sunrise[i]);
    const sunset = formatTimeStr(daily.sunset[i]);

    const item = document.createElement('div');
    item.className = 'timeline-item';
    item.innerHTML = `
      <div class="timeline-summary">
        <div class="timeline-day">${dayLabel}</div>
        <img class="timeline-icon" src="${iconUrl(code, 1)}" alt="weather icon" />
        <div class="timeline-desc">${wmo[0]}</div>
        <div class="timeline-temps">
          <span class="temps-max">${maxT}°</span>
          <span class="temps-min">${minT}°</span>
        </div>
        <span class="timeline-chevron">▼</span>
      </div>
      <div class="timeline-details">
        <div class="td-grid">
          <div class="td-box"><strong>🌧️ Rain/Snow:</strong> ${prec} mm</div>
          <div class="td-box"><strong>☀️ UV Max:</strong> ${uv}</div>
          <div class="td-box"><strong>🌪️ Peak Wind:</strong> ${windSpeed} km/h ${windDir}</div>
          <div class="td-box"><strong>🌅 Sun:</strong> ${sunrise} / ${sunset}</div>
        </div>
      </div>
    `;

    item.addEventListener('click', () => {
      const wasActive = item.classList.contains('active');
      container.querySelectorAll('.timeline-item').forEach(el => el.classList.remove('active'));
      if (!wasActive) {
        item.classList.add('active');
      }
    });

    container.appendChild(item);
  }
}

/* Forecast Weather List population */
function renderForecastWeatherList(daily) {
  const container = $('forecast-weather-list');
  container.innerHTML = '';

  // indices 7 to 13 are future forecast
  for (let i = 7; i < 14; i++) {
    const dateStr = daily.time[i];
    const code = daily.weather_code[i];
    const wmo = WMO[code] ?? ['Unknown', '01'];
    const maxT = Math.round(daily.temperature_2m_max[i]);
    const minT = Math.round(daily.temperature_2m_min[i]);
    const dayLabel = i === 7 ? 'Today' : new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long' });

    const prec = daily.precipitation_sum[i] !== undefined ? daily.precipitation_sum[i].toFixed(1) : '0.0';
    const uv = daily.uv_index_max[i] !== null && daily.uv_index_max[i] !== undefined ? Math.round(daily.uv_index_max[i]) : 'N/A';
    const windSpeed = daily.wind_speed_10m_max[i] !== undefined ? Math.round(daily.wind_speed_10m_max[i]) : '--';
    const windDir = getWindDirection(daily.wind_direction_10m_dominant[i]);
    const sunrise = formatTimeStr(daily.sunrise[i]);
    const sunset = formatTimeStr(daily.sunset[i]);

    const item = document.createElement('div');
    item.className = 'timeline-item';
    item.innerHTML = `
      <div class="timeline-summary">
        <div class="timeline-day">${dayLabel}</div>
        <img class="timeline-icon" src="${iconUrl(code, 1)}" alt="weather icon" />
        <div class="timeline-desc">${wmo[0]}</div>
        <div class="timeline-temps">
          <span class="temps-max">${maxT}°</span>
          <span class="temps-min">${minT}°</span>
        </div>
        <span class="timeline-chevron">▼</span>
      </div>
      <div class="timeline-details">
        <div class="td-grid">
          <div class="td-box"><strong>🌧️ Rain/Snow:</strong> ${prec} mm</div>
          <div class="td-box"><strong>☀️ UV Max:</strong> ${uv}</div>
          <div class="td-box"><strong>🌪️ Peak Wind:</strong> ${windSpeed} km/h ${windDir}</div>
          <div class="td-box"><strong>🌅 Sun:</strong> ${sunrise} / ${sunset}</div>
        </div>
      </div>
    `;

    item.addEventListener('click', () => {
      const wasActive = item.classList.contains('active');
      container.querySelectorAll('.timeline-item').forEach(el => el.classList.remove('active'));
      if (!wasActive) {
        item.classList.add('active');
      }
    });

    container.appendChild(item);
  }
}

/* ─────────────────────────────────────────────────────
   AUTHENTICATION & USER SESSIONS (Email / Phone)
   ───────────────────────────────────────────────────── */
let currentUser = null;
let currentOtpCode = '';
let otpCountdown = 30;
let otpInterval = null;

function loadSession() {
  const session = localStorage.getItem('ecosphere_user');
  if (session) {
    currentUser = JSON.parse(session);
    // Add loaded favorites to globe markers
    currentUser.favorites.forEach(f => {
      activeMarkers.push({ lat: f.lat, lng: f.lon, name: f.name, type: 'favorite' });
    });
    updateGlobeLabels();
    renderFavoritesList();
    show('favorites-panel');
    $('auth-btn-text').textContent = 'Sign Out';
  } else {
    currentUser = null;
    hide('favorites-panel');
    $('auth-btn-text').textContent = 'Sign In';
  }
  updateFavoriteHeartState();
}

function updateFavoriteHeartState() {
  const heart = $('fav-btn');
  if (!currentUser || !currentSelectedCoords) {
    heart.classList.remove('active');
    return;
  }
  const isFav = currentUser.favorites.some(f => 
    Math.abs(f.lat - currentSelectedCoords.lat) < 0.05 && 
    Math.abs(f.lon - currentSelectedCoords.lon) < 0.05
  );
  if (isFav) heart.classList.add('active');
  else heart.classList.remove('active');
}

// Validation checkers
function validateIdentifier(val) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^\+?[0-9]{10,15}$/;
  return emailRegex.test(val) || phoneRegex.test(val);
}

// Modal open/close trigger events
function openAuthModal() {
  show('login-modal');
  show('login-modal-backdrop');
  $('login-identifier').value = '';
  hide('auth-error');
  show('auth-step-input');
  hide('auth-step-otp');
  clearInterval(otpInterval);
}

function closeAuthModal() {
  hide('login-modal');
  hide('login-modal-backdrop');
}

$('auth-trigger-btn').addEventListener('click', () => {
  if (currentUser) {
    // Logout
    localStorage.removeItem('ecosphere_user');
    // Clear favorite pins from globe
    activeMarkers = activeMarkers.filter(m => m.type !== 'favorite');
    updateGlobeLabels();
    loadSession();
  } else {
    openAuthModal();
  }
});

$('modal-close-btn').addEventListener('click', closeAuthModal);
$('login-modal-backdrop').addEventListener('click', closeAuthModal);

// Step 1: Submit Form to send OTP
$('auth-form').addEventListener('submit', e => {
  e.preventDefault();
  const val = $('login-identifier').value.trim();
  
  if (!validateIdentifier(val)) {
    show('auth-error');
    return;
  }
  hide('auth-error');
  
  // Generate random 6-digit code
  currentOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  $('otp-hint-code').textContent = currentOtpCode;
  $('otp-target-label').textContent = val;
  
  // Show notification simulation
  alert(`[EcoSphere Simulation] OTP Sent to ${val}: Use verification code ${currentOtpCode}`);
  
  // Move to Step 2
  hide('auth-step-input');
  show('auth-step-otp');
  
  // Setup timer
  otpCountdown = 30;
  $('otp-timer').textContent = otpCountdown;
  clearInterval(otpInterval);
  otpInterval = setInterval(() => {
    otpCountdown--;
    $('otp-timer').textContent = otpCountdown;
    if (otpCountdown <= 0) {
      clearInterval(otpInterval);
      // Let user resend
      $('otp-timer-wrap').innerHTML = `<a href="#" id="resend-otp-link" style="color:var(--accent); text-decoration:none; font-weight:700;">Resend Code</a>`;
      $('resend-otp-link').addEventListener('click', ev => {
        ev.preventDefault();
        // Re-submit flow
        $('auth-form').dispatchEvent(new Event('submit'));
      });
    }
  }, 1000);

  // Clear inputs and focus first digit
  document.querySelectorAll('.otp-digit').forEach(inp => inp.value = '');
  document.querySelectorAll('.otp-digit')[0].focus();
});

// Step 2: Auto tabs focus OTP inputs
const otpDigits = document.querySelectorAll('.otp-digit');
otpDigits.forEach((el, idx) => {
  el.addEventListener('input', () => {
    if (el.value.length === 1 && idx < 5) {
      otpDigits[idx + 1].focus();
    }
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'Backspace' && el.value.length === 0 && idx > 0) {
      otpDigits[idx - 1].focus();
    }
  });
});

// Verify OTP
$('otp-form').addEventListener('submit', e => {
  e.preventDefault();
  
  let userEnteredCode = '';
  otpDigits.forEach(el => userEnteredCode += el.value);

  if (userEnteredCode !== currentOtpCode) {
    show('otp-error');
    return;
  }
  hide('otp-error');

  // Verify successful
  const identifier = $('login-identifier').value.trim();
  currentUser = { identifier, favorites: [] };
  
  localStorage.setItem('ecosphere_user', JSON.stringify(currentUser));
  closeAuthModal();
  loadSession();
});

/* ─────────────────────────────────────────────────────
   FAVORITES SYSTEM (Save cities & place Pins)
   ───────────────────────────────────────────────────── */
function renderFavoritesList() {
  const container = $('favorites-list');
  container.innerHTML = '';
  if (!currentUser) return;

  currentUser.favorites.forEach((fav, index) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="fav-city">${esc(fav.name)} <span class="country-badge">${esc(fav.country)}</span></span>
      <button class="fav-remove-btn" data-index="${index}" title="Remove favorite">&times;</button>
    `;
    // Click target to fly to location
    li.addEventListener('click', e => {
      if (e.target.classList.contains('fav-remove-btn')) return;
      myGlobe.pointOfView({ lat: fav.lat, lng: fav.lon, altitude: 1.4 }, 1200);
      loadWeather(fav.lat, fav.lon, { city: fav.name, country: fav.country });
    });
    container.appendChild(li);
  });

  // Bind remove handlers
  container.querySelectorAll('.fav-remove-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      removeFavorite(+btn.dataset.index);
    });
  });
}

function removeFavorite(idx) {
  if (!currentUser) return;
  const removed = currentUser.favorites.splice(idx, 1)[0];
  
  // Update localStorage
  localStorage.setItem('ecosphere_user', JSON.stringify(currentUser));
  
  // Remove pin from active markers
  activeMarkers = activeMarkers.filter(m => 
    !(m.type === 'favorite' && Math.abs(m.lat - removed.lat) < 0.05 && Math.abs(m.lng - removed.lon) < 0.05)
  );
  
  updateGlobeLabels();
  renderFavoritesList();
  updateFavoriteHeartState();
}

$('fav-btn').addEventListener('click', () => {
  if (!currentUser) {
    openAuthModal();
    return;
  }
  if (!currentSelectedCoords) return;

  const lat = currentSelectedCoords.lat;
  const lon = currentSelectedCoords.lon;
  const name = currentSelectedCoords.name;
  const country = currentSelectedCoords.country;

  const matchIdx = currentUser.favorites.findIndex(f => 
    Math.abs(f.lat - lat) < 0.05 && Math.abs(f.lon - lon) < 0.05
  );

  if (matchIdx >= 0) {
    // Already favorite, remove it
    currentUser.favorites.splice(matchIdx, 1);
    activeMarkers = activeMarkers.filter(m => 
      !(m.type === 'favorite' && Math.abs(m.lat - lat) < 0.05 && Math.abs(m.lng - lon) < 0.05)
    );
  } else {
    // Add to favorites
    currentUser.favorites.push({ lat, lon, name, country });
    activeMarkers.push({ lat, lng: lon, name, type: 'favorite' });
  }

  // Update
  localStorage.setItem('ecosphere_user', JSON.stringify(currentUser));
  updateGlobeLabels();
  renderFavoritesList();
  updateFavoriteHeartState();
});

/* Geolocation button handler */
$('location-btn').addEventListener('click', () => {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }

  const btn = $('location-btn');
  btn.style.pointerEvents = 'none';
  btn.style.opacity = '0.5';

  navigator.geolocation.getCurrentPosition(
    pos => {
      btn.style.pointerEvents = '';
      btn.style.opacity = '';
      myGlobe.pointOfView({ lat: pos.coords.latitude, lng: pos.coords.longitude, altitude: 1.4 }, 1200);
      loadWeather(pos.coords.latitude, pos.coords.longitude);
    },
    err => {
      btn.style.pointerEvents = '';
      btn.style.opacity = '';
      alert('Could not determine your location. Please select one manually on the globe.');
    },
    { timeout: 8000 }
  );
});

/* ── Init ── */
window.addEventListener('resize', () => {
  resizeFX();
  if (myGlobe) {
    // Globe.gl automatically adjusts size to its parent container on window resize
  }
});

// Start clock logic
function startClock() {
  const el = $('panel-time-label');
  const tick = () => {
    if (el && !$('weather-panel').classList.contains('hidden')) {
      el.textContent = new Date().toLocaleString('en-US', {
        weekday: 'long', hour: '2-digit', minute: '2-digit'
      });
    }
  };
  setInterval(tick, 30000);
}

// Begin execution
resizeFX();
initGlobe();
loadSession();
startClock();

// Load New Delhi default if not logged in
if (!currentUser) {
  loadWeather(28.6139, 77.2090, { city: 'New Delhi', country: 'IN' });
}

// ── ZOOM PREVENTION (ONLY earth can be zoomed, NOT the whole page) ──
window.addEventListener('wheel', (e) => {
  if (e.ctrlKey) {
    e.preventDefault();
  }
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && (e.key === '+' || e.key === '-' || e.key === '=')) {
    e.preventDefault();
  }
});

// Prevent pinch-to-zoom touch gestures on the page body
document.addEventListener('touchstart', (e) => {
  if (e.touches.length > 1) {
    e.preventDefault();
  }
}, { passive: false });

// Prevent scroll events from propagating to the globe when scrolling overlay panels
const stopScrollPropagation = (el) => {
  if (!el) return;
  const stopEvent = (e) => e.stopPropagation();
  el.addEventListener('wheel', stopEvent, { passive: true });
  el.addEventListener('mousewheel', stopEvent, { passive: true });
  el.addEventListener('DOMMouseScroll', stopEvent, { passive: true });
  el.addEventListener('touchstart', stopEvent, { passive: true });
  el.addEventListener('touchmove', stopEvent, { passive: true });
};

stopScrollPropagation($('weather-panel'));
stopScrollPropagation($('favorites-panel'));
stopScrollPropagation($('login-modal'));
stopScrollPropagation(document.querySelector('.header'));

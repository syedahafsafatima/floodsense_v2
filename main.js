let currentMonth = 7;
let history = [];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function readInputs() {
  return {
    month: currentMonth,
    rain:  +document.getElementById('s_rain').value,
    hum:   +document.getElementById('s_hum').value,
    cloud: +document.getElementById('s_cloud').value,
    sun:   +document.getElementById('s_sun').value,
    temp:  +document.getElementById('s_temp').value,
    alt:   +document.getElementById('s_alt').value,
  };
}

function updateLabels(inputs) {
  document.getElementById('v_rain').textContent  = inputs.rain + ' mm';
  document.getElementById('v_hum').textContent   = inputs.hum + '%';
  document.getElementById('v_cloud').textContent = parseFloat(inputs.cloud).toFixed(1);
  document.getElementById('v_sun').textContent   = parseFloat(inputs.sun).toFixed(1) + ' h';
  document.getElementById('v_temp').textContent  = inputs.temp + '°C';
  document.getElementById('v_alt').textContent   = inputs.alt;
}

async function callPredict(inputs) {
  const res = await fetch('/predict', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(inputs)
  });
  return await res.json();
}

function showResult(data) {
  const flood = data.flood === 1;
  const pct   = data.probability;
  const card  = document.getElementById('resultCard');
  card.className = 'result-card ' + (flood ? 'flood' : 'safe');
  document.getElementById('spinner').style.display    = 'none';
  document.getElementById('resultBody').style.display = 'block';
  document.getElementById('resultIcon').textContent    = flood ? '⚠️' : '✅';
  document.getElementById('resultVerdict').textContent = flood ? 'Flood Risk' : 'No Flood';
  document.getElementById('resultProb').textContent    = 'Probability: ' + pct + '%';
  const fill = document.getElementById('probFill');
  fill.style.width      = pct + '%';
  fill.style.background = flood ? '#ef4444' : '#22c55e';
  document.getElementById('floodWarning').style.display = flood ? 'block' : 'none';
}

let debounceTimer = null;
function update() {
  const inputs = readInputs();
  updateLabels(inputs);
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    document.getElementById('spinner').style.display    = 'flex';
    document.getElementById('resultBody').style.display = 'none';
    try {
      const data = await callPredict(inputs);
      showResult(data);
    } catch (err) {
      document.getElementById('spinner').style.display    = 'none';
      document.getElementById('resultBody').style.display = 'block';
      document.getElementById('resultVerdict').textContent = 'Server offline';
      document.getElementById('resultProb').textContent    = 'Run: python app.py';
    }
  }, 300);
}

// ── MONTH BUTTONS ──
document.querySelectorAll('.mbtn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentMonth = +btn.dataset.m;
    document.querySelectorAll('.mbtn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    update();
  });
});

// ── SLIDERS ──
['s_rain','s_hum','s_cloud','s_sun','s_temp','s_alt'].forEach(id => {
  document.getElementById(id).addEventListener('input', update);
});

// ── PRESETS ──
function applyPreset(type) {
  if (type === 'high') {
    document.getElementById('s_rain').value  = 950;
    document.getElementById('s_hum').value   = 93;
    document.getElementById('s_cloud').value = 8.5;
    document.getElementById('s_sun').value   = 1.5;
    document.getElementById('s_temp').value  = 27;
    document.getElementById('s_alt').value   = 4;
    currentMonth = 7;
  } else {
    document.getElementById('s_rain').value  = 20;
    document.getElementById('s_hum').value   = 50;
    document.getElementById('s_cloud').value = 1.5;
    document.getElementById('s_sun').value   = 10;
    document.getElementById('s_temp').value  = 16;
    document.getElementById('s_alt').value   = 32;
    currentMonth = 1;
  }
  document.querySelectorAll('.mbtn').forEach(b =>
    b.classList.toggle('active', +b.dataset.m === currentMonth)
  );
  update();
}

// ── FETCH CURRENT WEATHER (Open-Meteo — free, no API key needed) ──
async function fetchCurrentWeather() {
  const btn    = document.getElementById('fetchWeatherBtn');
  const status = document.getElementById('weatherStatus');

  btn.disabled   = true;
  btn.textContent = 'Locating...';
  status.textContent = '';

  if (!navigator.geolocation) {
    status.textContent = 'Geolocation not supported';
    btn.disabled = false;
    btn.textContent = 'Get My Weather';
    return;
  }

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const lat = pos.coords.latitude.toFixed(4);
    const lon = pos.coords.longitude.toFixed(4);
    btn.textContent = 'Fetching weather...';

    try {
      // Open-Meteo: free, no API key, real-time weather
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,cloud_cover,precipitation&timezone=auto`;
      const res  = await fetch(url);
      const data = await res.json();
      const cur  = data.current;

      // Fill in sliders with real values
      const temp  = Math.round(cur.temperature_2m);
      const hum   = Math.round(cur.relative_humidity_2m);
      const cloud = Math.round((cur.cloud_cover / 100) * 10 * 2) / 2; // 0-100% → 0-10 scale
      const rain  = Math.min(Math.round(cur.precipitation * 30), 1200); // mm/hr estimate

      document.getElementById('s_temp').value  = Math.max(10, Math.min(35, temp));
      document.getElementById('s_hum').value   = Math.max(30, Math.min(100, hum));
      document.getElementById('s_cloud').value = Math.max(0, Math.min(10, cloud));
      document.getElementById('s_rain').value  = rain;

      // Set current month automatically
      const month = new Date().getMonth() + 1;
      currentMonth = month;
      document.querySelectorAll('.mbtn').forEach(b =>
        b.classList.toggle('active', +b.dataset.m === month)
      );

      status.textContent = `Filled from your location (${lat}, ${lon})`;
      status.style.color = '#22c55e';
      update();

    } catch (e) {
      status.textContent = 'Could not fetch weather. Check connection.';
      status.style.color = '#ef4444';
    }

    btn.disabled    = false;
    btn.textContent = 'Get My Weather';

  }, () => {
    status.textContent = 'Location access denied.';
    status.style.color = '#ef4444';
    btn.disabled    = false;
    btn.textContent = 'Get My Weather';
  });
}

// ── LOG + HISTORY ──
async function logPrediction() {
  const inputs = readInputs();
  try {
    const data = await callPredict(inputs);
    history.unshift({
      month: MONTHS[currentMonth - 1],
      rain:  inputs.rain,
      hum:   inputs.hum,
      prob:  data.probability,
      flood: data.flood === 1
    });
    renderHistory();
  } catch (e) {}
}

function renderHistory() {
  const el = document.getElementById('historyList');
  if (!history.length) {
    el.innerHTML = '<p class="empty-msg">No predictions logged yet. Move sliders and click + Log.</p>';
    return;
  }
  el.innerHTML = history.slice(0, 8).map(h => `
    <div class="hist-item">
      <span style="font-family:var(--mono);font-size:10px;color:var(--accent2)">${h.month}</span>
      <span>${h.rain}mm · ${h.hum}%RH</span>
      <span style="font-family:var(--mono);font-size:11px">${h.prob}%</span>
      <span class="hbadge ${h.flood ? 'flood' : 'safe'}">${h.flood ? 'FLOOD' : 'SAFE'}</span>
    </div>`).join('');
}

function clearHistory() {
  history = [];
  renderHistory();
}

update();

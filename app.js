/**
 * SKYVAULT — Weather App
 * Stack: HTML + CSS + Vanilla JS + OpenWeatherMap API
 *
 * 🔑 HOW TO GET YOUR API KEY:
 *    1. Go to https://openweathermap.org/api
 *    2. Sign up for a free account
 *    3. Go to API keys section in your profile
 *    4. Copy your key and paste it below
 */

const API_KEY = 'YOUR_API_KEY_HERE'; // ← Replace with your OpenWeatherMap API key

// ============================================================
// DOM ELEMENTS
// ============================================================

const cityInput    = document.getElementById('cityInput');
const searchBtn    = document.getElementById('searchBtn');
const weatherCard  = document.getElementById('weatherCard');
const loadingEl    = document.getElementById('loading');
const errorMsg     = document.getElementById('errorMsg');
const errorText    = document.getElementById('errorText');
const suggestions  = document.getElementById('suggestions');
const apiBanner    = document.getElementById('apiBanner');

const elCityName   = document.getElementById('cityName');
const elCountry    = document.getElementById('countryName');
const elDateLabel  = document.getElementById('dateLabel');
const elWeatherIcon= document.getElementById('weatherIcon');
const elCondition  = document.getElementById('condition');
const elTempValue  = document.getElementById('tempValue');
const elFeelsLike  = document.getElementById('feelsLike');
const elHumidity   = document.getElementById('humidity');
const elWind       = document.getElementById('windSpeed');
const elPressure   = document.getElementById('pressure');
const elVisibility = document.getElementById('visibility');
const elSunrise    = document.getElementById('sunrise');
const elSunset     = document.getElementById('sunset');
const elTempMax    = document.getElementById('tempMax');
const elTempMin    = document.getElementById('tempMin');
const btnC         = document.getElementById('btnC');
const btnF         = document.getElementById('btnF');

// ============================================================
// STATE
// ============================================================

let currentTempC   = null;
let currentUnit    = 'C';
let currentData    = null;
let suggestTimeout = null;

// Popular cities for quick suggestions
const POPULAR_CITIES = [
  'London', 'New York', 'Tokyo', 'Paris', 'Sydney',
  'Berlin', 'Toronto', 'Dubai', 'Singapore', 'Kyiv',
  'Lviv', 'Kharkiv', 'Odessa', 'Warsaw', 'Prague',
  'Vienna', 'Amsterdam', 'Barcelona', 'Rome', 'Madrid'
];

// ============================================================
// INIT
// ============================================================

window.addEventListener('DOMContentLoaded', () => {
  updateClock();
  setInterval(updateClock, 1000);
  checkApiKey();

  // Try geolocation on load
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
      ()  => {} // Silent fail — user will search manually
    );
  }
});

// ============================================================
// CLOCK
// ============================================================

function updateClock() {
  const now = new Date();
  document.getElementById('headerTime').textContent =
    now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

// ============================================================
// API KEY CHECK
// ============================================================

function checkApiKey() {
  if (API_KEY === 'YOUR_API_KEY_HERE' || !API_KEY) {
    apiBanner.classList.remove('hidden');
  } else {
    apiBanner.classList.add('hidden');
  }
}

// ============================================================
// SEARCH
// ============================================================

searchBtn.addEventListener('click', handleSearch);

cityInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    hideSuggestions();
    handleSearch();
  }
});

cityInput.addEventListener('input', () => {
  const val = cityInput.value.trim();
  clearTimeout(suggestTimeout);

  if (val.length < 2) {
    hideSuggestions();
    return;
  }

  suggestTimeout = setTimeout(() => showSuggestions(val), 280);
});

cityInput.addEventListener('blur', () => {
  setTimeout(hideSuggestions, 180);
});

function handleSearch() {
  const city = cityInput.value.trim();
  if (!city) return;
  fetchWeatherByCity(city);
}

// ============================================================
// SUGGESTIONS
// ============================================================

function showSuggestions(query) {
  const lower = query.toLowerCase();
  const matches = POPULAR_CITIES
    .filter(c => c.toLowerCase().startsWith(lower) && c.toLowerCase() !== lower)
    .slice(0, 5);

  if (!matches.length) { hideSuggestions(); return; }

  suggestions.innerHTML = matches.map(city => `
    <div class="suggestion-item" data-city="${city}">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2a7 7 0 0 1 7 7c0 5.25-7 13-7 13S5 14.25 5 9a7 7 0 0 1 7-7z"/>
        <circle cx="12" cy="9" r="2.5"/>
      </svg>
      ${city}
    </div>
  `).join('');

  suggestions.querySelectorAll('.suggestion-item').forEach(item => {
    item.addEventListener('click', () => {
      cityInput.value = item.dataset.city;
      hideSuggestions();
      fetchWeatherByCity(item.dataset.city);
    });
  });

  suggestions.classList.add('open');
}

function hideSuggestions() {
  suggestions.classList.remove('open');
  suggestions.innerHTML = '';
}

// ============================================================
// FETCH — BY CITY NAME
// ============================================================

async function fetchWeatherByCity(city) {
  if (API_KEY === 'YOUR_API_KEY_HERE' || !API_KEY) {
    showError('Please add your OpenWeatherMap API key in app.js first.');
    return;
  }

  showLoading();
  hideError();
  hideCard();

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const res  = await fetch(url);

    if (!res.ok) {
      if (res.status === 404) throw new Error('City not found. Please check the spelling.');
      if (res.status === 401) throw new Error('Invalid API key. Check your key in app.js.');
      throw new Error(`Error ${res.status}. Please try again.`);
    }

    const data = await res.json();
    renderWeather(data);
  } catch (err) {
    showError(err.message || 'Something went wrong. Please try again.');
  } finally {
    hideLoading();
  }
}

// ============================================================
// FETCH — BY COORDINATES (geolocation)
// ============================================================

async function fetchWeatherByCoords(lat, lon) {
  if (API_KEY === 'YOUR_API_KEY_HERE' || !API_KEY) return;

  showLoading();
  hideError();
  hideCard();

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const res  = await fetch(url);

    if (!res.ok) throw new Error(`Error ${res.status}`);

    const data = await res.json();
    cityInput.value = data.name;
    renderWeather(data);
  } catch {
    // Silent fail for auto-location
  } finally {
    hideLoading();
  }
}

// ============================================================
// RENDER
// ============================================================

function renderWeather(data) {
  currentData = data;
  currentTempC = data.main.temp;

  const { name, sys, main, weather, wind, visibility } = data;
  const w = weather[0];

  // Location & date
  elCityName.textContent  = name;
  elCountry.textContent   = `${sys.country} · ${getTimezone(data.timezone)}`;
  elDateLabel.textContent = formatDate(new Date());

  // Icon & condition
  elWeatherIcon.src = `https://openweathermap.org/img/wn/${w.icon}@2x.png`;
  elWeatherIcon.alt = w.description;
  elCondition.textContent = capitalise(w.description);

  // Temperature
  renderTemp();

  // Stats
  elHumidity.textContent  = `${main.humidity}%`;
  elWind.textContent      = `${Math.round(wind.speed * 3.6)} km/h`;
  elPressure.textContent  = `${main.pressure} hPa`;
  elVisibility.textContent= visibility ? `${(visibility / 1000).toFixed(1)} km` : 'N/A';

  // Sun
  elSunrise.textContent   = formatTime(sys.sunrise, data.timezone);
  elSunset.textContent    = formatTime(sys.sunset,  data.timezone);

  // Min / Max
  elTempMax.textContent = formatTempDisplay(main.temp_max);
  elTempMin.textContent = formatTempDisplay(main.temp_min);

  // Theme
  applyTheme(w.id, w.icon);

  showCard();
}

// ============================================================
// TEMPERATURE TOGGLE
// ============================================================

btnC.addEventListener('click', () => { currentUnit = 'C'; updateUnitButtons(); renderTemp(); });
btnF.addEventListener('click', () => { currentUnit = 'F'; updateUnitButtons(); renderTemp(); });

function renderTemp() {
  if (currentTempC === null || !currentData) return;

  const { main } = currentData;
  elTempValue.textContent = formatTempDisplay(main.temp);
  elFeelsLike.innerHTML   = `Feels like <span>${formatTempDisplay(main.feels_like)}</span>`;
  elTempMax.textContent   = formatTempDisplay(main.temp_max);
  elTempMin.textContent   = formatTempDisplay(main.temp_min);
}

function formatTempDisplay(tempC) {
  if (currentUnit === 'C') return `${Math.round(tempC)}°C`;
  return `${Math.round(tempC * 9/5 + 32)}°F`;
}

function updateUnitButtons() {
  btnC.classList.toggle('active', currentUnit === 'C');
  btnF.classList.toggle('active', currentUnit === 'F');
}

// ============================================================
// THEME ENGINE
// ============================================================

const THEMES = {
  // Thunderstorm
  2: 'storm',
  // Drizzle / Rain
  3: 'rainy',
  5: 'rainy',
  // Snow
  6: 'snow',
  // Atmosphere (fog, mist)
  7: 'cloudy',
  // Clear
  800: 'clear',
  // Clouds
  80: 'cloudy',
};

function applyTheme(weatherId, icon) {
  const isNight = icon.includes('n');
  let theme = 'clear';

  if (isNight) {
    theme = 'night';
  } else {
    const id = weatherId;
    if (id >= 200 && id < 300) theme = 'storm';
    else if (id >= 300 && id < 600) theme = 'rainy';
    else if (id >= 600 && id < 700) theme = 'snow';
    else if (id >= 700 && id < 800) theme = 'cloudy';
    else if (id === 800) theme = 'sunny';
    else if (id > 800) theme = 'cloudy';
  }

  document.body.className = `theme-${theme}`;
}

// ============================================================
// HELPERS
// ============================================================

function formatDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
}

function formatTime(unix, timezoneOffset) {
  const utcMs   = unix * 1000;
  const localMs = utcMs + timezoneOffset * 1000;
  const d       = new Date(localMs);
  const h       = String(d.getUTCHours()).padStart(2, '0');
  const m       = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function getTimezone(offsetSec) {
  const h = Math.floor(Math.abs(offsetSec) / 3600);
  const m = Math.floor((Math.abs(offsetSec) % 3600) / 60);
  const sign = offsetSec >= 0 ? '+' : '-';
  return `UTC${sign}${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

function capitalise(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ============================================================
// UI STATE HELPERS
// ============================================================

function showLoading()  { loadingEl.classList.add('visible'); }
function hideLoading()  { loadingEl.classList.remove('visible'); }
function showCard()     { weatherCard.classList.add('visible'); }
function hideCard()     { weatherCard.classList.remove('visible'); }
function hideError()    { errorMsg.classList.remove('visible'); }

function showError(msg) {
  errorText.textContent = msg;
  errorMsg.classList.add('visible');
  hideCard();
}

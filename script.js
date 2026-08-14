const citySelect = document.getElementById('city-select');
const getWeatherButton = document.getElementById('get-weather-btn');
const locationButton = document.getElementById('location-btn');
const weatherCard = document.getElementById('weather-card');
const statusMessage = document.getElementById('status-message');

const weatherCodes = {
  0: ['Clear sky', '☀️'], 1: ['Mainly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'],
  45: ['Foggy', '🌫️'], 48: ['Rime fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'],
  55: ['Heavy drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
  71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 80: ['Rain showers', '🌦️'],
  81: ['Rain showers', '🌧️'], 82: ['Heavy showers', '⛈️'], 95: ['Thunderstorm', '⛈️']
};

function setStatus(message, isError = false) { statusMessage.textContent = message; statusMessage.classList.toggle('error', isError); }
function setLoading(isLoading) {
  getWeatherButton.disabled = isLoading;
  locationButton.disabled = isLoading;
  getWeatherButton.textContent = isLoading ? 'Loading…' : 'Get weather →';
}

async function getWeather() {
  const selectedCity = citySelect.value;
  if (!selectedCity) { setStatus('Please select a city first.', true); weatherCard.hidden = true; return; }
  setLoading(true); setStatus('Finding the latest conditions…');
  try {
    const geocodeResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(selectedCity)}&count=1&language=en&format=json`);
    if (!geocodeResponse.ok) throw new Error('Location lookup failed');
    const place = (await geocodeResponse.json()).results?.[0];
    if (!place) throw new Error('Location not found');
    const weatherData = await fetchWeather(place.latitude, place.longitude);
    showWeather(weatherData, place);
    setStatus(`Updated for ${place.name}.`);
  } catch (error) { weatherCard.hidden = true; setStatus('Something went wrong, please try again later.', true); }
  finally { setLoading(false); }
}

async function fetchWeather(latitude, longitude) {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m&timezone=auto`;
  const weatherResponse = await fetch(weatherUrl);
  if (!weatherResponse.ok) throw new Error('Weather request failed');
  return weatherResponse.json();
}

async function getLocalWeather() {
  if (!navigator.geolocation) { setStatus('Your browser does not support location services.', true); return; }
  setLoading(true); setStatus('Requesting your location…');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      setStatus('Finding local weather…');
      const weatherData = await fetchWeather(coords.latitude, coords.longitude);
      let place = { name: 'Your location', country_code: '' };
      try {
        const placeResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${coords.latitude}&longitude=${coords.longitude}&count=1&language=en&format=json`);
        if (placeResponse.ok) place = (await placeResponse.json()).results?.[0] || place;
      } catch { /* Weather is still useful if reverse geocoding is unavailable. */ }
      showWeather(weatherData, place);
      setStatus(`Updated for ${place.name}.`);
    } catch (error) { weatherCard.hidden = true; setStatus('Something went wrong, please try again later.', true); }
    finally { setLoading(false); }
  }, () => { setLoading(false); setStatus('Location access was denied. Please select a city instead.', true); }, { enableHighAccuracy: false, timeout: 10000 });
}

function showWeather(data, place) {
  const current = data.current;
  const [condition, icon] = weatherCodes[current.weather_code] || ['Unknown conditions', '🌡️'];
  document.getElementById('location').textContent = [place.name, place.country_code].filter(Boolean).join(', ');
  document.getElementById('weather-main').textContent = condition;
  document.getElementById('main-temperature').textContent = Math.round(current.temperature_2m);
  document.getElementById('feels-like').textContent = Math.round(current.apparent_temperature);
  document.getElementById('humidity').textContent = current.relative_humidity_2m;
  document.getElementById('wind').textContent = Math.round(current.wind_speed_10m);
  document.getElementById('wind-gust').textContent = Math.round(current.wind_gusts_10m);
  const weatherIcon = document.getElementById('weather-icon');
  weatherIcon.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${icon}</text></svg>`)}`;
  weatherIcon.alt = condition;
  weatherCard.hidden = false;
}

getWeatherButton.addEventListener('click', getWeather);
locationButton.addEventListener('click', getLocalWeather);
citySelect.addEventListener('change', () => { if (citySelect.value) setStatus('Ready when you are.'); });

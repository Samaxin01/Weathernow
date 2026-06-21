// =====================
// ELEMENTS
// =====================
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");

const cityName = document.getElementById("cityName");
const temperature = document.getElementById("temperature");
const condition = document.getElementById("condition");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const forecastBox = document.getElementById("forecast");
const favList = document.getElementById("favList");

// =====================
// STATE
// =====================
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let hourlyChartInstance = null;

// =====================
// FLAGS (basic mapping)
// =====================
const countryFlags = {
    Nigeria: "🇳🇬",
    "United States": "🇺🇸",
    UK: "🇬🇧",
    Canada: "🇨🇦",
    France: "🇫🇷",
    Germany: "🇩🇪",
    India: "🇮🇳",
    Japan: "🇯🇵"
};

// =====================
// GET CITY COORDINATES
// =====================
async function getCoordinates(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1`;

    const res = await fetch(url);
    const data = await res.json();

    if (!data.results) {
        alert("City not found!");
        return null;
    }

    return data.results[0];
}

// =====================
// MAIN WEATHER FUNCTION
// =====================
async function getWeather(city) {
    const location = await getCoordinates(city);
    if (!location) return;

    const { latitude, longitude, name, country } = location;

    const flag = countryFlags[country] || "🌍";

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;

    const res = await fetch(url);
    const data = await res.json();

    const current = data.current_weather;

    // =====================
    // UI UPDATE
    // =====================
    cityName.textContent = `${flag} ${name}, ${country}`;
    temperature.textContent = `${Math.round(current.temperature)}°C`;
    condition.textContent = getWeatherText(current.weathercode);

    humidity.textContent = `${data.hourly.relative_humidity_2m[0]}%`;
    wind.textContent = `${current.windspeed} km/h`;

    // =====================
    // AUTO THEME
    // =====================
    autoTheme(current.weathercode, current.temperature);

    // =====================
    // FORECAST
    // =====================
    let html = "";
    const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

    for (let i = 0; i < 7; i++) {
        const max = data.daily.temperature_2m_max[i];
        const min = data.daily.temperature_2m_min[i];
        const code = data.daily.weathercode[i];

        const date = new Date();
        date.setDate(date.getDate() + i);

        html += `
        <div class="day">
            <p>${days[date.getDay()]}</p>
            <span>${getWeatherEmoji(code)} ${Math.round(max)}°C / ${Math.round(min)}°C</span>
        </div>
        `;
    }

    forecastBox.innerHTML = html;

    // =====================
    // HOURLY CHART
    // =====================
    renderHourlyChart(data.hourly);

    // Save last city
    localStorage.setItem("lastCity", city);
}

// =====================
// WEATHER TEXT
// =====================
function getWeatherText(code) {
    if (code === 0) return "Clear Sky ☀️";
    if (code <= 3) return "Cloudy ☁️";
    if (code <= 48) return "Fog 🌫️";
    if (code <= 67) return "Rain 🌧️";
    if (code <= 77) return "Snow 🌨️";
    return "Storm ⛈️";
}

function getWeatherEmoji(code) {
    if (code === 0) return "☀️";
    if (code <= 3) return "☁️";
    if (code <= 48) return "🌫️";
    if (code <= 67) return "🌧️";
    return "⛈️";
}

// =====================
// AUTO THEME SYSTEM 🎨
// =====================
function autoTheme(code, temp) {
    let theme = "";

    if (code <= 3) {
        theme = "#111827"; // cloudy = dark
    } else if (code <= 67) {
        theme = "#1e3a8a"; // rain = blue
    } else if (temp >= 30) {
        theme = "#7c2d12"; // hot = brown
    } else {
        theme = "#374151"; // windy = grey
    }

    document.body.style.background = theme;
}

// =====================
// FAVORITES ⭐
// =====================
function saveFavorite(city) {
    if (!favorites.includes(city)) {
        favorites.push(city);
        localStorage.setItem("favorites", JSON.stringify(favorites));
        renderFavorites();
    }
}

function renderFavorites() {
    favList.innerHTML = "";

    favorites.forEach(city => {
        const span = document.createElement("span");
        span.textContent = city;

        span.onclick = () => {
            getWeather(city);
        };

        favList.appendChild(span);
    });
}

// =====================
// HOURLY CHART 📊
// =====================
function renderHourlyChart(hourlyData) {
    const ctx = document.getElementById("hourlyChart").getContext("2d");

    const labels = hourlyData.time.slice(0, 12).map(t => {
        const date = new Date(t);
        return `${date.getHours()}:00`;
    });

    const temps = hourlyData.temperature_2m.slice(0, 12);

    if (hourlyChartInstance) {
        hourlyChartInstance.destroy();
    }

    hourlyChartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Hourly Temp (°C)",
                data: temps,
                borderColor: "#00c6ff",
                backgroundColor: "rgba(0,198,255,0.2)",
                tension: 0.4,
                fill: true,
                pointRadius: 3
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: { color: "#fff" }
                }
            },
            scales: {
                x: { ticks: { color: "#fff" } },
                y: { ticks: { color: "#fff" } }
            }
        }
    });
}

// =====================
// AUTO LOCATION 📍
// =====================
function getLocationWeather() {
    navigator.geolocation.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;

        const res = await fetch(url);
        const data = await res.json();

        const current = data.current_weather;

        cityName.textContent = `📍 My Location`;
        temperature.textContent = `${Math.round(current.temperature)}°C`;
        condition.textContent = getWeatherText(current.weathercode);

        humidity.textContent = `${data.hourly.relative_humidity_2m[0]}%`;
        wind.textContent = `${current.windspeed} km/h`;

        autoTheme(current.weathercode, current.temperature);
        renderHourlyChart(data.hourly);
    });
}

// =====================
// EVENTS
// =====================
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (city) {
        getWeather(city);
        saveFavorite(city);
    }
});

cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        getWeather(cityInput.value.trim());
    }
});

// =====================
// INIT
// =====================
renderFavorites();

const lastCity = localStorage.getItem("lastCity");
if (lastCity) {
    getWeather(lastCity);
} else {
    getLocationWeather();
}
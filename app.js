
// Get HTML elements
const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchButton = document.getElementById("searchButton");
const statusMessage = document.getElementById("status");
const weatherContent = document.getElementById("weatherContent");
const currentWeather = document.getElementById("currentWeather");
const forecast = document.getElementById("forecast");

// Weather code descriptions from Open-Meteo
const weatherCodes = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Heavy Drizzle",
    56: "Freezing Drizzle",
    57: "Heavy Freezing Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    66: "Freezing Rain",
    67: "Heavy Freezing Rain",
    71: "Light Snow",
    73: "Moderate Snow",
    75: "Heavy Snow",
    77: "Snow Grains",
    80: "Light Rain Showers",
    81: "Moderate Rain Showers",
    82: "Heavy Rain Showers",
    85: "Light Snow Showers",
    86: "Heavy Snow Showers",
    95: "Thunderstorm",
    96: "Thunderstorm with Hail",
    99: "Heavy Thunderstorm with Hail"
};

// Create HTML elements safely
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

// Find city using Geocoding API
async function findCity(name) {

    const url =
        "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
        encodeURIComponent(name);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("The city search service is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please check the city name.");
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country || "Unknown Country",
        latitude: city.latitude,
        longitude: city.longitude
    };
}

// Get current weather and five-day forecast
async function getWeather(latitude, longitude) {

    const url =
        "https://api.open-meteo.com/v1/forecast?" +
        "latitude=" + latitude +
        "&longitude=" + longitude +
        "&current=temperature_2m,weather_code" +
        "&daily=temperature_2m_max,temperature_2m_min,weather_code" +
        "&forecast_days=5" +
        "&timezone=auto";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not load the weather forecast.");
    }

    return await response.json();
}

// Display current weather
function displayCurrentWeather(city, weather) {

    currentWeather.replaceChildren();

    const heading = createElement(
        "h2",
        "",
        city.name
    );

    const country = createElement(
        "p",
        "country",
        city.country
    );

    const temperature = createElement(
        "p",
        "temperature",
        Math.round(weather.current.temperature_2m) + "°C"
    );

    const condition = createElement(
        "p",
        "condition",
        weatherCodes[weather.current.weather_code] || "Unknown Conditions"
    );

    const details = createElement(
        "div",
        "weather-details",
        ""
    );

    const live = createElement(
        "div",
        "detail",
        "Live Weather"
    );

    const weatherType = createElement(
        "div",
        "detail",
        "Condition: " +
        (weatherCodes[weather.current.weather_code] || "Unknown")
    );

    details.append(live, weatherType);

    currentWeather.append(
        heading,
        country,
        temperature,
        condition,
        details
    );
}

// Display five-day weather forecast
function displayForecast(weather) {

    forecast.replaceChildren();

    weather.daily.time.forEach(function(date, index) {

        const card = createElement(
            "article",
            "forecast-card",
            ""
        );

        const day = new Date(date + "T12:00:00");

        const dayName = createElement(
            "p",
            "day",
            day.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short"
            })
        );

        const condition = createElement(
            "p",
            "forecast-condition",
            weatherCodes[weather.daily.weather_code[index]] || "Unknown"
        );

        const high = createElement(
            "p",
            "high",
            Math.round(weather.daily.temperature_2m_max[index]) + "°C"
        );

        const low = createElement(
            "p",
            "low",
            "Low: " +
            Math.round(weather.daily.temperature_2m_min[index]) + "°C"
        );

        card.append(dayName, condition, high, low);

        forecast.appendChild(card);
    });
}

// Search and display weather
async function searchWeather(cityName) {

    const name = cityName.trim();

    if (!name) {
        statusMessage.textContent = "Please enter a city name.";
        return;
    }

    searchButton.disabled = true;
    searchButton.textContent = "Loading...";

    statusMessage.textContent = "Fetching live weather...";

    weatherContent.hidden = true;

    try {

        const city = await findCity(name);

        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        displayCurrentWeather(city, weather);
        displayForecast(weather);

        weatherContent.hidden = false;

        statusMessage.textContent =
            "Weather updated for " + city.name + ".";

        // Remember last searched city
        localStorage.setItem("lastCity", city.name);

    } catch (error) {

        statusMessage.textContent =
            error instanceof TypeError
                ? "Network problem. Please check your internet connection."
                : error.message;

        weatherContent.hidden = true;

    } finally {

        searchButton.disabled = false;
        searchButton.textContent = "Search";
    }
}

// Handle search form
form.addEventListener("submit", function(event) {

    event.preventDefault();

    searchWeather(cityInput.value);
});

// Load previous city when website opens
const lastCity = localStorage.getItem("lastCity");

if (lastCity) {

    cityInput.value = lastCity;

    searchWeather(lastCity);
}

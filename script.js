const form = document.getElementById("search");
const statusText = document.getElementById("status");
const result = document.getElementById("result");
let latestSearch = 0;

function show(id, text) {
  document.getElementById(id).textContent = text;
}

// Turn the weather code number into words and a background style
function describe(code) {
  if (code === 0) return ["Clear sky", ""];
  if (code <= 3) return ["Partly cloudy or overcast", "cloudy"];
  if (code <= 48) return ["Foggy", "cloudy"];
  if (code <= 67) return ["Rain or drizzle", "rainy"];
  if (code <= 77) return ["Snow", "cloudy"];
  if (code <= 82) return ["Rain showers", "rainy"];
  if (code <= 86) return ["Snow showers", "cloudy"];
  return ["Thunderstorm", "rainy"];
}

async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = document.getElementById("city").value.trim();
  if (!city) return;
  const thisSearch = ++latestSearch;
  statusText.textContent = "Loading...";
  result.hidden = true;

  try {
    // Step 1: find the city's location
    const geo = await getJSON(
      "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + encodeURIComponent(city)
    );
    if (thisSearch !== latestSearch) return;
    if (!geo.results) {
      statusText.textContent = "City not found. Check the spelling and try again.";
      return;
    }
    const place = geo.results[0];

    // Step 2: get the weather for that location
    const data = await getJSON(
      "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + place.latitude + "&longitude=" + place.longitude +
      "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
      "&timezone=auto&forecast_days=5"
    );
    if (thisSearch !== latestSearch) return;

    // Step 3: put it on the page
    const now = data.current;
    const [words, look] = describe(now.weather_code);
    document.body.className = look;
    show("place", [place.name, place.country].filter(Boolean).join(", "));
    show("temp", Math.round(now.temperature_2m) + "°C");
    show("sky", words);
    show("details", `Humidity ${now.relative_humidity_2m}%. Wind ${Math.round(now.wind_speed_10m)} km/h.`);

    const list = document.getElementById("days");
    list.innerHTML = "";
    data.daily.time.forEach((date, i) => {
      const item = document.createElement("li");
      const day = new Date(date + "T12:00").toLocaleDateString("en", { weekday: "short" });
      const high = Math.round(data.daily.temperature_2m_max[i]);
      const low = Math.round(data.daily.temperature_2m_min[i]);
      [day, describe(data.daily.weather_code[i])[0], `${high}° / ${low}°`].forEach((text) => {
        const span = document.createElement("span");
        span.textContent = text;
        item.appendChild(span);
      });
      list.appendChild(item);
    });

    statusText.textContent = "";
    result.hidden = false;
  } catch (error) {
    if (thisSearch !== latestSearch) return;
    statusText.textContent = "Couldn't load the weather. Check your internet and try again.";
  }
});

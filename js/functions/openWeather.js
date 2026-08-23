import { getFromStorage } from "./localData.js";

// let openWeatherConfig;
// if (localStorage.hasOwnProperty(OW_CONFIG_NAME)) {
//     openWeatherConfig = JSON.parse(localStorage.getItem(OW_CONFIG_NAME));
// }

async function getOWUrl() {
    let url = new URL("onecall", "https://api.openweathermap.org/data/3.0/");
    // Параметри запиту
    const { openWeatherConfig } = window;
    let params = {
        lat: openWeatherConfig.lat,
        lon: openWeatherConfig.lon,
        appid: openWeatherConfig.API_KEY,
        lang: "ua",
        units: "metric",
    };
    // Додавання параметрів до URL
    url.search = new URLSearchParams(params);
    return url;
}

let curDayNum = new Date().getDay();
let weather = [];
let currentWeather = {};
function parseWeather(weatherObj) {
    // console.log(weatherJSON);
    const w = weatherObj.current;
    currentWeather = {
        temp: Math.round(w.temp) + "°C",
        iconName: w.weather[0].icon,
        weather: w.weather[0].description,
        humidity: w.humidity + "%",
        feelsTemp: Math.round(w.feels_like) + "°C",
        windSpeed: Math.round(w.wind_speed) + "м/с",
        sunrise: new Date(w.sunrise * 1000),
        sunset: new Date(w.sunset * 1000),
    };
    weatherObj.daily.forEach((day) => {
        let dayWeather = {
            minTemp: Math.round(day.temp.min),
            maxTemp: Math.round(day.temp.max),
            humidity: day.humidity,
            weather: day.weather[0].description,
            iconName: day.weather[0].icon,
            precipitationProb: Math.round(day.pop * 100) ?? 0,
        };

        weather.push(dayWeather);
    });
    return { currentWeather, weather };
    // updateClockWeather(currentWeather);
    // createHeaderWeather(currentWeather);
    // createWeatherCards(weather);
}
export async function getWeather() {
    const cachedData = JSON.parse(localStorage.getItem(CACHE_STORAGE_NAME)) || {};

    const cachedWeather = cachedData.weather;
    const isWeatherActual = () => cachedWeather.date && Date.now() - cachedWeather.date < 1000 * 60 * 60;
    const hasWeatherData = () => Boolean(cachedData.weather?.currentWeather && cachedData.weather?.weather);

    if (cachedWeather && isWeatherActual() && hasWeatherData()) {
        const { currentWeather, weather } = cachedData.weather;
        return { currentWeather, weather };
    }
    else {
        const { currentWeather, weather } = await fetch(await getOWUrl())
            .then((resp) => resp.json())
            .then((respJSON) => parseWeather(respJSON));
        cachedData.weather ??= {};
        cachedData.weather = {
            date: Date.now(),
            currentWeather,
            weather,
        }
        localStorage.setItem(CACHE_STORAGE_NAME, JSON.stringify(cachedData));
        return { currentWeather, weather };
    }




}
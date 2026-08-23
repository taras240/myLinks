import { fromHtml } from "../functions/html.js";

let curDayNum = new Date().getDay();
export function weatherCards(weather) {
    const now = new Date();
    const cards = weather.map((day, index) => {
        const date = new Date(now);
        date.setDate(now.getDate() + index);
        const curDay = date.toLocaleDateString("uk-UA", {
            weekday: "long"
        })
        const weatherCard = fromHtml(`
            <div class="weather-card card-one">
                <div class="weather-card_day">${curDay}</div>
                <span class="weather-card_min-temp">${day.minTemp}</span> /
                <span class="weather-card_max-temp">${day.maxTemp}</span>

                <img
                    class="weather-card_max-icon"
                    src="https://openweathermap.org/img/wn/${day.iconName}@2x.png"
                />
                <div class="weather-card_description">${day.weather}</div>
                <div class="weather-card_precipitation-prob">${day.precipitationProb}%</div>
            </div>  
        `);
        return weatherCard;
    });
    return cards;
}
export function WeatherHintElement(currentWeather) {
    const formatTime = (timeString) => new Date(timeString).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
    const headerWeatherHint = fromHtml(`
        <div class="header-weather_hint hint">
            <div class="header-hint_temp">
                Температура: ${currentWeather.temp}
            </div>
            <div class="header-hint_feels-temp">
                Відчувається як: ${currentWeather.feelsTemp}
            </div>
            <div class="header-hint_weather">
                Погода: ${currentWeather.weather}
            </div>
            <div class="header-hint_humidity">
                Вологість: ${currentWeather.humidity}
            </div>
            <div class="header-hint_wind">
                Швидкість вітру: ${currentWeather.windSpeed}
            </div>
            <div class="header-hint_wind">
                Схід сонця: ${formatTime(currentWeather.sunrise)}
            </div>
            <div class="header-hint_wind">
                Захід сонця: ${formatTime(currentWeather.sunset)}
            </div>
        </div>
    `);
    return headerWeatherHint;
}
import { inputType } from "../enums/inputTypes.js";
import { fromHtml } from "../functions/html.js";
import { saveToStorage } from "../functions/localData.js";
import { inputElements } from "./inputElements.js";
const HeaderElement = ({ onClose }) => {
    const element = fromHtml(`
            <div class="creation-header_container">
                <h2 class="creation-header">Settings</h2>
                <button class="header-btn close-btn"/>
            </div>
        `);
    element.querySelector(".close-btn").addEventListener("click", () => onClose?.());
    return element;
}
const ContentElement = ({ items }) => {
    const container = fromHtml(`
        <div class="modal__content"/>
    `);
    const elements = items.map(item => {
        return inputElements[item.type](item);
    })
    container.append(...elements);
    return container;
}
function getSettingsData(container) {
    const OWApiKey = container.querySelector("#ow-key-input")?.value || "";
    const weatherLatitude = container.querySelector("#ow-latitude-input")?.value || "";
    const weatherLongitude = container.querySelector("#ow-longitude-input")?.value || "";
    const settings = {
        weatherConfig: {
            API_KEY: OWApiKey,
            lat: weatherLatitude,
            lon: weatherLongitude
        }
    }
    return settings;
}
export function SettingsElement() {
    const saveSettings = (container) => {
        const settings = getSettingsData(container);
        saveToStorage(settings);
        localStorage.removeItem(CACHE_STORAGE_NAME);
        location.reload();
    }
    const items = [
        {
            type: inputType.container,
            label: "OpenWeather Data",
            items: [
                {
                    type: inputType.textInput,
                    placeholder: "API Key",
                    id: "ow-key-input",
                    value: openWeatherConfig.API_KEY,
                    classList: ["full-line"]
                },
                {
                    type: inputType.textInput,
                    placeholder: "Latitude",
                    id: "ow-latitude-input",
                    value: openWeatherConfig.lat,
                    classList: ["full-line"]
                },
                {
                    type: inputType.textInput,
                    placeholder: "Longitude",
                    id: "ow-longitude-input",
                    value: openWeatherConfig.lon,
                    classList: ["full-line"]
                },
            ]
        },
        {
            type: inputType.lineContainer,
            items: [
                {
                    type: inputType.button,
                    label: "Cancel",
                    onClick: (event) => event.target.closest(".modal__container").remove(),
                },
                {
                    type: inputType.button,
                    label: "Save",
                    onClick: (event) => saveSettings(event.target.closest(".modal__container")),
                },
            ]
        }


    ]
    const container = fromHtml(`
        <div class="modal__container" />
    `);
    const header = HeaderElement({ onClose: () => container.remove() });
    const content = ContentElement({ items })
    container.append(header, content);
    return container;
} 
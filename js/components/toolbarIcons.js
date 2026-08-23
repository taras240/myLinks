import { fromHtml } from "../functions/html.js";

export const ToolbarIconElement = ({ title, iconUrl, onClick }) => {
    const container = fromHtml(`
        <div class="toolbar__app-container" title="${title}">
              <img class="app-icon" src="${iconUrl}"></img>
            </div>
        `);
    container.addEventListener("click", onClick)
    return container;
}
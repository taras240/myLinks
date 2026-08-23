import { inputType } from "../enums/inputTypes.js";
import { fromHtml } from "../functions/html.js";

export const inputElements = {
    textInput: ({ placeholder, id, value, classList = [] }) => fromHtml(`
        <input class="${classList.join(" ")}" type="text" placeholder="${placeholder}" id="${id}" value="${value || ""}" title="${placeholder}">
    `),
    radio: ({ label, id, name, value, isChecked }) => fromHtml(`
        <div>
            <input id="${id}" class="radio-link-type" type="radio" name="${name}" ${isChecked ? "checked" : ""}>
            <label for="${id}">${label}</label>
        </div>
    `),
    checkbox: ({ label, id, value, isChecked }) => fromHtml(`
        <div>
            <input id="${id}" type="checkbox" ${isChecked ? "checked" : ""
        }>
            <label for="${id}">${label}</label>
        </div>
    `),
    [inputType.button]: ({ id, classList = [], label, onClick }) => {
        const button = fromHtml(`
            <button id="${id}" class="btn ${classList.join(" ")}">
                ${label}
            </button>
        `);
        button.addEventListener("click", (event) => {
            onClick?.(event);
        });
        return button;
    },
    [inputType.container]: ({ label, items }) => {
        const elements = items.map(item => inputElements[item.type](item));
        const container = fromHtml(`
            <div class="input-container">
                <h2 class="input-container__header">${label}</h2>
            </div>
        `);
        container.append(...elements);
        return container;
    },
    [inputType.lineContainer]: ({ items, classList = [] }) => {
        const elements = items.map(item => inputElements[item.type](item));
        const container = fromHtml(`
            <div class="input-line-container ${classList.join(" ")}"/>
        `);
        container.append(...elements);
        return container;
    }
}
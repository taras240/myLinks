import { fromHtml } from "../functions/html.js";
import { saveWidgetsData } from "../functions/localData.js";
function getNoteConfig(widgetID) {
    const widgetData = window.widgetsData[widgetID] || {};
    return widgetData;
}
async function saveNoteData(widgetID, props) {
    widgetsData[widgetID] ??= {};
    Object.assign(widgetsData[widgetID], props);
    await saveWidgetsData();
}
async function removeNote(widgetID) {
    delete window.widgetsData[widgetID];
    window.widgetsData.savedNotes = window.widgetsData.savedNotes.filter(id => id !== widgetID);
    await saveWidgetsData();
}

const NOTE_COLORS = [
    "#e8b84a",
    "#ef6f6c",
    "#74c69d",
    "#64b5f6",
    "#b892ff",
    "#f08cbe",
    "#90a4ae",
];

function NoteColorPanel({ widgetID, color, deleteProtected, closeBtn, container }) {
    const panel = fromHtml(`
        <div class="note__color-panel" aria-label="Колір нотатки"></div>
    `);

    const trigger = fromHtml(`
        <button class="note__color-trigger" type="button" aria-label="Вибрати колір нотатки" aria-expanded="false"></button>
    `);
    const swatches = fromHtml(`<div class="note__color-options"></div>`);
    const deleteProtection = fromHtml(`
        <label class="note__delete-protection">
            <input class="note__delete-checkbox" type="checkbox" />
            <svg class="note__delete-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" />
                <rect x="5" y="10" width="14" height="11" rx="2" />
            </svg>
        </label>
    `);
    const deleteCheckbox = deleteProtection.querySelector(".note__delete-checkbox");
    deleteCheckbox.checked = deleteProtected;
    deleteCheckbox.setAttribute("aria-label", "Блокувати видалення");

    deleteCheckbox.addEventListener("change", async () => {
        closeBtn.hidden = deleteCheckbox.checked;
        await saveNoteData(widgetID, { deleteProtected: deleteCheckbox.checked });
    });

    const setActiveColor = noteColor => {
        trigger.style.setProperty("--swatch-color", noteColor);
        swatches.querySelectorAll(".note__color-swatch").forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.color === noteColor));
        });
    };

    NOTE_COLORS.forEach(noteColor => {
        const swatch = fromHtml(`
            <button class="note__color-swatch" type="button" aria-label="Змінити колір нотатки"></button>
        `);
        swatch.dataset.color = noteColor;
        swatch.style.setProperty("--swatch-color", noteColor);
        swatch.setAttribute("aria-pressed", String(noteColor === color));

        swatch.addEventListener("click", async () => {
            container.style.setProperty("--note-accent", noteColor);
            setActiveColor(noteColor);
            panel.classList.remove("note__color-panel--open");
            trigger.setAttribute("aria-expanded", "false");
            await saveNoteData(widgetID, { color: noteColor });
        });

        swatches.append(swatch);
    });

    trigger.addEventListener("click", () => {
        const isOpen = panel.classList.toggle("note__color-panel--open");
        trigger.setAttribute("aria-expanded", String(isOpen));
    });

    setActiveColor(color);
    panel.append(trigger, swatches, deleteProtection);
    return panel;
}

function NoteContentElement({ content, deleteProtected, widgetID, onClose }) {
    const container = fromHtml(`
        <div class="note__content-container"/>`);
    const text = fromHtml(`<textarea class="note__textarea" spellcheck="false">${content}</textarea>`)
    const closeBtn = fromHtml(`<button class="note__close" type="button" aria-label="Видалити нотатку"></button>`);
    closeBtn.hidden = deleteProtected;

    closeBtn.addEventListener("click", () => {
        onClose?.();
        container.closest(".note__container")?.remove();
    });

    const resizeText = () => {
        const computed = window.getComputedStyle(text);
        const lineHeight = parseFloat(computed.lineHeight) || parseFloat(computed.fontSize) * 1.5;
        const minHeight = parseFloat(computed.minHeight) || lineHeight;

        if (!text.value) {
            text.style.height = `${minHeight}px`;
            return;
        }

        text.style.height = "0";
        const nextHeight = Math.max(minHeight, text.scrollHeight);
        text.style.height = `${nextHeight}px`;
    };
    text.addEventListener("input", resizeText);
    text.addEventListener("change", async () => {
        await saveNoteData(widgetID, { content: text.value });
    })
    resizeText();
    container.append(closeBtn, text);
    return container;
}

export function QuickNoteElement({ id }) {

    const noteData = getNoteConfig(id) || {};
    const content = noteData.content || "";
    const color = NOTE_COLORS.includes(noteData.color) ? noteData.color : NOTE_COLORS[0];
    const deleteProtected = noteData.deleteProtected === true;
    const container = fromHtml(`
        <div id="${id}" class="note__container"></div>
    `);
    container.style.setProperty("--note-accent", color);

    const mainContent = NoteContentElement({
        widgetID: id,
        content,
        deleteProtected,
        onClose: () => removeNote(id),
    });
    const closeBtn = mainContent.querySelector(".note__close");
    const colorPanel = NoteColorPanel({
        widgetID: id,
        color,
        deleteProtected,
        closeBtn,
        container,
    });

    container.append(mainContent, colorPanel);
    container.addEventListener("focusin", () => {
        container.classList.add("note__container--editing");
    });
    return container;
}
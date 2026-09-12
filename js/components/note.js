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
function NoteContentElement({ content, widgetID, onClose }) {
    const container = fromHtml(`
        <div class="note__content-container"/>`);
    const text = fromHtml(`<textarea class="note__textarea" spellcheck="false">${content}</textarea>`)
    const closeBtn = fromHtml(`<button class="note__close" type="button" aria-label="Видалити нотатку"></button>`);

    closeBtn.addEventListener("click", () => {
        onClose?.();
        container.closest(".note__container")?.remove();
    });

    const resizeText = () => {
        text.style.height = "auto";
        text.style.height = `${text.scrollHeight}px`;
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
    const container = fromHtml(`
        <div id="${id}" class="note__container"></div>
    `);

    const mainContent = NoteContentElement({
        widgetID: id,
        content,
        onClose: () => removeNote(id),
    });

    container.append(mainContent);
    return container;
}
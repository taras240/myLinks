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
function moveEvent({ widget, event, onEnd }) {
    const { left, top } = widget.getBoundingClientRect();
    onEnd ??= async () => {
        const widgetID = widget.id;
        const rect = widget.getBoundingClientRect();
        await saveNoteData(widgetID, {
            x: rect.left + "px",
            y: rect.top + "px",
        });
    }
    // Запам'ятовуємо, де саме всередині вікна схопили курсором
    const offsetX = event.clientX - left;
    const offsetY = event.clientY - top;

    const onMouseMoveEvent = (event) => {
        setPosition(event, offsetX, offsetY, widget);
    };

    const onMouseUpEvent = () => {
        removeEvents();
        onEnd?.();
    };

    const removeEvents = () => {
        widget.classList.remove("dragable");

        document.removeEventListener("mousemove", onMouseMoveEvent);
        document.removeEventListener("mouseup", onMouseUpEvent);
    };

    const addEvents = () => {
        widget.classList.add("dragable");

        document.addEventListener("mousemove", onMouseMoveEvent);
        document.addEventListener("mouseup", onMouseUpEvent);
    };

    addEvents();
}

function setPosition(event, offsetX, offsetY, widget) {
    event.preventDefault();

    const XPos = event.clientX - offsetX;
    const YPos = event.clientY - offsetY;

    widget.style.left = `${XPos}px`;
    widget.style.top = `${YPos}px`;
}

function NoteHeaderElement({ title, onClose }) {

    const header = fromHtml(`
        <div class="note__header-container">
            <h2 class="note__title">${title}</h2>
            <div class="header__buttons-container">
                <button class="header-btn close-btn"></button>
            </div>
        </div>
    `);

    const closeBtn = header.querySelector(".close-btn");

    closeBtn?.addEventListener("mousedown", event => {
        event.stopPropagation();
    });

    closeBtn?.addEventListener("click", event => {
        event.stopPropagation();

        onClose?.();
        event.target.closest(".note__container")?.remove();
    });
    header.addEventListener("mousedown", event => {
        const widget = event.target.closest(".note__container");

        if (!widget) return;

        moveEvent({
            widget,
            event,
            onEnd: null
        });
    });

    return header;
}

function NoteContentElement({ content, widgetID }) {
    const container = fromHtml(`
        <div class="note__content-container"/>`);
    const text = fromHtml(`<textarea class="note__textarea" spellcheck="false">${content}</textarea>`)
    text.addEventListener("change", async (event) => {
        await saveNoteData(widgetID, { content: text.value });
    })
    container.append(text);
    return container;
}

export function QuickNoteElement({ id }) {

    const noteData = getNoteConfig(id) || {};
    const content = noteData.content || "";
    const title = noteData.title || "Note"
    const setSavedPosition = ({ noteData }) => {
        const { x, y } = noteData;
        container.style.left = x || "100px";
        container.style.top = y || "100px";
    }
    const container = fromHtml(`
        <div id="${id}" class="note__container"></div>
    `);

    const header = NoteHeaderElement({ title, onClose: () => removeNote(id) });
    const mainContent = NoteContentElement({ widgetID: id, content });

    container.append(header, mainContent);
    setSavedPosition({ noteData });
    return container;
}
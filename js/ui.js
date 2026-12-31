import { ContextMenuElement, setContextMenuPosition } from "./components/contextMenu.js";
import { CreationFormElement } from "./components/creationElement.js";
import { FolderModalElement } from "./components/folderElement.js";
import { getFolderLinkElements } from "./components/linkListElements.js";
import { QuickNoteElement } from "./components/note.js";
import { SettingsElement } from "./components/settings.js";
import { weatherCards, WeatherHintElement } from "./components/weather.js";
import { inputType } from "./enums/inputTypes.js";
import { getLinkItem, initLinkList, removeLinkItem, saveLinkItem, updateItemsOrder } from "./functions/listWorker.js";
import { exportData, importData, initDefaultLocalData, isLocalDataOK, saveWidgetsData } from "./functions/localData.js";
import { getWeather } from "./functions/openWeather.js";

export class UI {
    links = [];
    curFolder = "root";
    contextMenuItems = (contextEvent) => {
        const parentFolder = contextEvent.target.closest(`#folder_container`);
        const folderID = parentFolder?.dataset.parentID || "root";
        return [
            {
                type: inputType.button,
                label: "Homepage",
                onClick: () => this.openFolder("root"),
            },
            {
                type: inputType.button,
                label: "Налаштування",
                onClick: () => this.openSettings(),
            },
            {
                type: inputType.button,
                label: "Додати елемент",
                onClick: () => this.openCreation(folderID),
            },
            this.toMoveItemID ? {
                type: inputType.button,
                label: "Вставити сюди",
                onClick: (event) => {
                    this.pasteLink(folderID)
                },
            } : {},
            {
                type: inputType.container,
                label: "Дані",
                items: [
                    {
                        type: inputType.button,
                        label: "Зберегти в файл",
                        onClick: () => exportData(),
                    },
                    {
                        type: inputType.button,
                        label: "Відновити з файлу",
                        onClick: async () => {
                            await importData({
                                onLoad: async () => {
                                    await this.initData();
                                    // this.openFolder();
                                }
                            });
                        },
                    },
                ]
            }
        ]
    };
    linkContextMenu = (contextEvent, id) => {
        const parentFolder = contextEvent.target.closest(`#folder_container`);
        const folderID = parentFolder?.dataset.parentID || "root";
        return [
            {
                type: inputType.button,
                label: "Змінити елемент",
                onClick: () => this.openEditor(id),
            },
            {
                type: inputType.button,
                label: "Вирізати елемент",
                onClick: () => this.cutLink(id),
            },
            this.toMoveItemID ? {
                type: inputType.button,
                label: "Перемістити сюди",
                onClick: (event) => {
                    this.pasteLink(folderID)
                },
            } : {},
            {
                type: inputType.button,
                label: "Видалити елемент",
                onClick: () => this.removeLink(id),
            },
        ]
    }
    constructor() {
        this.setBGImage();
        this.initElements();
        this.initData();
        this.addEvents();
        this.startClock();
        this.initCalendar();
        this.initWeather();
        this.initNotes();

    }
    initCalendar(force = false) {
        const monthElement = document.querySelector(".calendar__month");
        const gridElement = document.querySelector(".calendar__grid");
        const todayEventsElement = document.querySelector(".calendar__today-events");
        if (!monthElement || !gridElement) return;

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const calendarKey = `${year}-${month}-${now.getDate()}`;
        if (!force && this.calendarKey === calendarKey && gridElement.childElementCount) return;
        this.calendarKey = calendarKey;
        const monthName = now.toLocaleDateString("uk-UA", {
            month: "long",
            year: "numeric",
        });
        monthElement.textContent = monthName;

        const weekDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
        gridElement.replaceChildren();

        weekDays.forEach(dayName => {
            const dayNameElement = document.createElement("div");
            dayNameElement.className = "calendar__weekday";
            dayNameElement.textContent = dayName;
            dayNameElement.setAttribute("role", "columnheader");
            gridElement.append(dayNameElement);
        });

        const firstDay = new Date(year, month, 1).getDay();
        const mondayBasedFirstDay = (firstDay + 6) % 7;
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let index = 0; index < mondayBasedFirstDay; index++) {
            gridElement.append(this.createCalendarDay("", false));
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const isToday = day === now.getDate();
            const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            gridElement.append(this.createCalendarDay(day, isToday, dateKey));
        }
        const usedCells = mondayBasedFirstDay + daysInMonth;
        const remainingCells = (7 - (usedCells % 7)) % 7;
        const nextMonth = new Date(year, month + 1, 1);
        const nextMonthYear = nextMonth.getFullYear();
        const nextMonthIndex = nextMonth.getMonth();
        const nextMonthDays = 7;
        for (let index = 0; index < nextMonthDays; index++) {
            const day = index + 1;
            const dateKey = `${nextMonthYear}-${String(nextMonthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            gridElement.append(this.createCalendarDay(day, false, dateKey, true));
        }

        if (todayEventsElement) {
            const todayKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
            const todayEvents = this.getCalendarEventsForDate(todayKey);
            todayEventsElement.replaceChildren();
            todayEventsElement.hidden = todayEvents.length === 0;

            todayEvents.forEach(event => {
                const eventElement = document.createElement("button");
                eventElement.type = "button";
                eventElement.className = "calendar__today-event";
                eventElement.textContent = event.text;
                eventElement.addEventListener("click", () => this.openCalendarEventModal(todayKey));
                todayEventsElement.append(eventElement);
            });
        }
    }
    createCalendarDay(day, isToday, dateKey, isOutsideMonth = false) {
        const dayElement = document.createElement("div");
        dayElement.className = "calendar__day";
        dayElement.setAttribute("role", "gridcell");
        if (!day) {
            dayElement.classList.add("calendar__day--empty");
        }
        if (isOutsideMonth) {
            dayElement.classList.add("calendar__day--outside");
        }
        if (isToday) {
            dayElement.classList.add("calendar__day--today");
            dayElement.setAttribute("aria-current", "date");
        }
        dayElement.textContent = day;
        if (dateKey) {
            const events = this.getCalendarEventsForDate(dateKey);
            if (events.length) {
                dayElement.classList.add("calendar__day--has-event");
                dayElement.title = events.map(event => event.text).join("; ");
                dayElement.setAttribute("aria-label", `${day}: ${events.map(event => event.text).join("; ")}`);
            }
            dayElement.tabIndex = 0;
            dayElement.addEventListener("click", () => this.openCalendarEventModal(dateKey));
            dayElement.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    this.openCalendarEventModal(dateKey);
                }
            });
        }
        return dayElement;
    }
    getCalendarEvents() {
        window.widgetsData ??= {};
        window.widgetsData.calendarEvents ??= [];
        return window.widgetsData.calendarEvents;
    }
    parseCalendarDate(dateKey) {
        const [year, month, day] = dateKey.split("-").map(Number);
        return new Date(Date.UTC(year, month - 1, day));
    }
    dateMatchesCalendarEvent(dateKey, event) {
        const date = this.parseCalendarDate(dateKey);
        const startDate = this.parseCalendarDate(event.date);
        if (event.excludedDates?.includes(dateKey)) return false;
        if (!event.repeat || !event.repeatUnit) {
            return dateKey === event.date;
        }

        const repeatCount = Math.max(1, Number(event.repeatCount) || 1);
        if (date < startDate) return false;

        if (event.repeatUnit === "days") {
            const diff = Math.round((date - startDate) / 86_400_000);
            return diff % repeatCount === 0;
        }
        if (event.repeatUnit === "weeks") {
            const diff = Math.round((date - startDate) / 86_400_000);
            return diff % (repeatCount * 7) === 0;
        }
        if (event.repeatUnit === "months") {
            const startYear = startDate.getUTCFullYear();
            const startMonth = startDate.getUTCMonth();
            const targetYear = date.getUTCFullYear();
            const targetMonth = date.getUTCMonth();
            const diff = (targetYear - startYear) * 12 + targetMonth - startMonth;
            return diff >= 0 && diff % repeatCount === 0 && date.getUTCDate() === startDate.getUTCDate();
        }
        return dateKey === event.date;
    }
    getCalendarEvent(dateKey) {
        return this.getCalendarEvents().find(event => this.dateMatchesCalendarEvent(dateKey, event));
    }
    getCalendarEventsForDate(dateKey) {
        return this.getCalendarEvents().filter(event => this.dateMatchesCalendarEvent(dateKey, event));
    }
    openCalendarEventModal(dateKey) {
        this.app.querySelector(".calendar-event-modal")?.remove();
        const dateEvents = this.getCalendarEventsForDate(dateKey);
        const modal = document.createElement("div");
        modal.className = "modal__container calendar-event-modal active";

        const header = document.createElement("div");
        header.className = "creation-header_container";
        const title = document.createElement("h2");
        title.className = "creation-header";
        const [year, month, day] = dateKey.split("-").map(Number);
        title.textContent = new Date(year, month - 1, day).toLocaleDateString("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "header-btn close-btn";
        closeButton.addEventListener("click", () => modal.remove());
        header.append(title, closeButton);

        const form = document.createElement("div");
        form.className = "calendar-event-modal__form";

        const eventListLabel = document.createElement("span");
        eventListLabel.className = "calendar-event-modal__list-label";
        eventListLabel.textContent = "Події дня";

        const eventList = document.createElement("div");
        eventList.className = "calendar-event-modal__list";

        const textLabel = document.createElement("label");
        textLabel.htmlFor = "calendar-event-text";
        textLabel.textContent = "Подія";
        const textInput = document.createElement("input");
        textInput.id = "calendar-event-text";
        textInput.type = "text";
        textInput.placeholder = "Назва події";

        const repeatLabel = document.createElement("label");
        repeatLabel.className = "calendar-event-modal__repeat-label";
        repeatLabel.textContent = "Повторювати кожні";

        const repeatCount = document.createElement("input");
        repeatCount.id = "calendar-event-repeat-count";
        repeatCount.type = "number";
        repeatCount.min = "1";
        repeatCount.step = "1";
        repeatCount.value = "1";

        const repeatUnit = document.createElement("select");
        repeatUnit.id = "calendar-event-repeat-unit";
        [
            ["", "Не повторювати"],
            ["days", "днів"],
            ["weeks", "тижнів"],
            ["months", "місяців"],
        ].forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            repeatUnit.append(option);
        });

        const repeatRow = document.createElement("div");
        repeatRow.className = "calendar-event-modal__repeat";
        repeatRow.append(repeatCount, repeatUnit);

        const footer = document.createElement("div");
        footer.className = "modal__footer-container calendar-event-modal__footer";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "btn calendar-event-modal__delete";
        deleteButton.textContent = "Видалити всю подію";
        deleteButton.hidden = true;

        const deleteOccurrenceButton = document.createElement("button");
        deleteOccurrenceButton.type = "button";
        deleteOccurrenceButton.className = "btn calendar-event-modal__delete-occurrence";
        deleteOccurrenceButton.textContent = "Видалити лише цю дату";
        deleteOccurrenceButton.hidden = true;

        const newButton = document.createElement("button");
        newButton.type = "button";
        newButton.className = "btn";
        newButton.textContent = "Нова подія";

        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "btn";
        saveButton.textContent = "Зберегти";

        let selectedEvent = null;

        const clearForm = () => {
            selectedEvent = null;
            textInput.value = "";
            repeatCount.value = "1";
            repeatUnit.value = "";
            deleteButton.hidden = true;
            deleteOccurrenceButton.hidden = true;
            eventList.querySelectorAll("button").forEach(button => button.classList.remove("calendar-event-modal__item--active"));
            textInput.focus();
        };

        const selectEvent = (event) => {
            selectedEvent = event;
            textInput.value = event.text;
            repeatCount.value = String(event.repeatCount || 1);
            repeatUnit.value = event.repeatUnit || "";
            deleteButton.hidden = false;
            deleteOccurrenceButton.hidden = !(event.repeatUnit || event.repeat);
            eventList.querySelectorAll("button").forEach(button => {
                button.classList.toggle("calendar-event-modal__item--active", button.dataset.eventId === event.id);
            });
        };

        dateEvents.forEach(event => {
            const eventButton = document.createElement("button");
            eventButton.type = "button";
            eventButton.className = "calendar-event-modal__item";
            eventButton.dataset.eventId = event.id;
            eventButton.textContent = event.text;
            eventButton.addEventListener("click", () => selectEvent(event));
            eventList.append(eventButton);
        });

        deleteButton.addEventListener("click", async () => {
            if (!selectedEvent) return;
            window.widgetsData.calendarEvents = this.getCalendarEvents().filter(item => item.id !== selectedEvent.id);
            await saveWidgetsData();
            this.initCalendar(true);
            eventList.querySelector(`[data-event-id="${selectedEvent.id}"]`)?.remove();
            clearForm();
        });

        deleteOccurrenceButton.addEventListener("click", async () => {
            if (!selectedEvent) return;
            window.widgetsData.calendarEvents = this.getCalendarEvents().map(item => {
                if (item.id !== selectedEvent.id) return item;
                const excludedDates = [...new Set([...(item.excludedDates || []), dateKey])];
                return { ...item, excludedDates };
            });
            await saveWidgetsData();
            modal.remove();
            this.initCalendar(true);
        });

        newButton.addEventListener("click", clearForm);

        saveButton.addEventListener("click", async () => {
            const text = textInput.value.trim();
            if (!text) {
                textInput.focus();
                return;
            }
            const events = this.getCalendarEvents();
            if (selectedEvent) {
                window.widgetsData.calendarEvents = events.map(item => item.id === selectedEvent.id ? {
                    ...item,
                    text,
                    repeat: Boolean(repeatUnit.value),
                    repeatCount: Math.max(1, Number.parseInt(repeatCount.value, 10) || 1),
                    repeatUnit: repeatUnit.value,
                } : item);
                const selectedButton = eventList.querySelector(`[data-event-id="${selectedEvent.id}"]`);
                if (selectedButton) selectedButton.textContent = text;
            } else {
                const newEvent = {
                    id: crypto.randomUUID(),
                    date: dateKey,
                    text,
                    repeat: Boolean(repeatUnit.value),
                    repeatCount: Math.max(1, Number.parseInt(repeatCount.value, 10) || 1),
                    repeatUnit: repeatUnit.value,
                };
                window.widgetsData.calendarEvents = [...events, newEvent];

                const eventButton = document.createElement("button");
                eventButton.type = "button";
                eventButton.className = "calendar-event-modal__item";
                eventButton.dataset.eventId = newEvent.id;
                eventButton.textContent = newEvent.text;
                eventButton.addEventListener("click", () => selectEvent(newEvent));
                eventList.append(eventButton);
                selectEvent(newEvent);
            }
            await saveWidgetsData();
            this.initCalendar(true);
        });
        footer.append(deleteOccurrenceButton, deleteButton, newButton, saveButton);

        form.append(eventListLabel, eventList, textLabel, textInput, repeatLabel, repeatRow, footer);
        modal.append(header, form);
        this.app.append(modal);
        if (dateEvents.length) {
            selectEvent(dateEvents[0]);
        } else {
            clearForm();
        }
    }
    startClock() {
        const setCurrentTime = () => {
            const getTime = () => new Date();
            const now = getTime();
            const time = now.toLocaleTimeString("uk-UA", {
                hour: "2-digit",
                minute: "2-digit",
            });
            this.clockContainer.innerHTML = `${time}`;
            this.clockWeatherContainer.innerText = now.toLocaleDateString("uk-UA", {
                weekday: "long",
                day: "numeric",
                month: "long"
            })
            this.initCalendar();
        }
        setCurrentTime();
        setInterval(() => setCurrentTime(), 5_000);
    }
    async initWeather() {
        const { currentWeather, weather } = await getWeather();
        this.currentWeather = currentWeather;
        const cards = weatherCards(weather);
        this.weatherContainer.append(...cards);
        this.currentWeatherIcon.src = `https://openweathermap.org/img/wn/${currentWeather.iconName}@2x.png`;
        this.currentWeatherSummary.innerText = `${currentWeather.weather}, ${currentWeather.temp}`;
        this.currentWeatherContainer.hidden = false;
    }
    openSettings() {
        const settings = SettingsElement({});
        this.app.append(settings);
    }
    async createNote() {
        const noteID = crypto.randomUUID();
        window.widgetsData.savedNotes ??= [];
        window.widgetsData.savedNotes.push(noteID);
        await saveWidgetsData();
        this.initNotes({ focusNoteID: noteID });
    }
    initNotes({ focusNoteID } = {}) {
        this.notesPanel?.remove();
        this.notesPanelToggle?.remove();
        const notesPanel = document.createElement("aside");
        notesPanel.className = "notes-panel";
        notesPanel.setAttribute("aria-label", "Нотатки");
        this.notesPanel = notesPanel;

        const notesPanelToggle = document.createElement("button");
        notesPanelToggle.className = "notes-panel__toggle";
        notesPanelToggle.type = "button";
        notesPanelToggle.textContent = "Нотатки";
        notesPanelToggle.setAttribute("aria-label", "Відкрити нотатки");
        notesPanelToggle.addEventListener("click", () => {
            notesPanel.classList.add("notes-panel--active");
            notesPanelToggle.classList.add("notes-panel__toggle--hidden");
        });
        this.notesPanelToggle = notesPanelToggle;

        const savedNotes = window.widgetsData?.savedNotes ?? [];
        savedNotes.forEach(noteID => {
            const note = QuickNoteElement({ id: noteID });
            notesPanel.append(note);
        });

        new Sortable(notesPanel, {
            animation: 150,
            draggable: ".note__container",
            filter: ".note__textarea, .note__color-trigger, .note__color-swatch, .note__delete-protection, .note__delete-checkbox, .note__close",
            preventOnFilter: false,
            onEnd: async () => {
                window.widgetsData.savedNotes = Array.from(
                    notesPanel.querySelectorAll(".note__container"),
                    note => note.id,
                );
                await saveWidgetsData();
            },
        });

        const addNoteButton = document.createElement("button");
        addNoteButton.className = "notes-panel__add";
        addNoteButton.type = "button";
        addNoteButton.textContent = "Додати нотатку";
        addNoteButton.addEventListener("click", () => this.createNote());
        notesPanel.append(addNoteButton);
        this.app.append(notesPanel, notesPanelToggle);

        if (focusNoteID) {
            notesPanel.classList.add("notes-panel--active");
            notesPanelToggle.classList.add("notes-panel__toggle--hidden");
            const newNoteText = document.getElementById(focusNoteID)?.querySelector(".note__textarea");
            const focusNewNote = () => {
                if (document.activeElement !== newNoteText) {
                    newNoteText?.focus({ preventScroll: true });
                }
            };
            focusNewNote();
            [0, 50, 150].forEach(delay => {
                setTimeout(focusNewNote, delay);
            });
        }
    }

    initElements() {
        const $ = document.querySelector(".main_container");
        this.app = $;

        //*       ELEMENTS INITIALIZATION
        this.clockContainer = $.querySelector(".time-block");
        this.clockWeatherContainer = $.querySelector(".weather-block");
        this.currentWeatherContainer = $.querySelector(".current-weather");
        this.currentWeatherIcon = $.querySelector(".current-weather__icon");
        this.currentWeatherSummary = $.querySelector(".current-weather__summary");
        this.linksContainer = $.querySelector(".links-container");
        this.folderContainer = $.querySelector(".folder_container");
        this.folderLinkContainer = $.querySelector(".folder-links");
        this.creationContainer = $.querySelector(".creator_container");

        //*        WEATHER ELEMENTS
        this.weatherContainer = $.querySelector(".weather_container");
        //*        SEARCH
        this.searchContainer = $.querySelector(".search-bar_container");
        this.searchBar = $.querySelector("#search-bar");
    }
    switchHidden() {
        this.showHidden = !this.showHidden;
        this.app.classList.toggle("show-hidden", this.showHidden);
        this.app.offsetWidth;
    }
    setBGImage() {
        // const bgImageElement = document.getElementById("bg-image");
        // let width = window.innerWidth;
        // let height = window.innerHeight;
        // let seed = new Date().getDate() * (new Date().getMonth() + 1);//Math.round(Math.random() * 1e3);
        // bgImageElement.src = `https://picsum.photos/id/${206}/${width}/${height}`;


    }
    async initData() {
        await this.loadData();
    }
    async loadData() {
        if (!(await isLocalDataOK())) {
            await initDefaultLocalData();
        }
        await initLinkList();
        this.openFolder();
    }
    saveData() {

    }
    addEvents() {
        document.addEventListener("pointerdown", (event) => {
            const clickedNote = event.target.closest(".note__container");
            this.notesPanel?.querySelectorAll(".note__container--editing").forEach(note => {
                if (note !== clickedNote) {
                    note.classList.remove("note__container--editing");
                    note.querySelector(".note__color-panel")?.classList.remove("note__color-panel--open");
                }
            });
            clickedNote?.classList.add("note__container--editing");

            if (event.target.closest(".notes-panel")) {
                this.notesPanel?.classList.add("notes-panel--active");
                this.notesPanelToggle?.classList.add("notes-panel__toggle--hidden");
                return;
            }
            this.notesPanel?.classList.remove("notes-panel--active");
            this.notesPanelToggle?.classList.remove("notes-panel__toggle--hidden");
        });
        this.app.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            let menu;
            this.app.querySelector(".context-menu")?.remove();
            if (event.target.closest(".link-card")) {
                const id = event.target.closest(".link-card").dataset.id;
                menu = ContextMenuElement({ menuItems: this.linkContextMenu(event, id), event });
            }
            else {
                menu = ContextMenuElement({ menuItems: this.contextMenuItems(event), event });
            }
            this.app.append(menu);
            setContextMenuPosition(menu);
        })
        this.app.addEventListener("click", (event) => {
            if (!event.target.closest(".modal__container,.context-menu")) {
                this.app.querySelectorAll(".modal__container")?.forEach(el => el.remove());
            }
            this.app.querySelectorAll(".context-menu")?.forEach(el => el.remove());
        })
        document.addEventListener("keydown", (e) => {
            switch (e.code) {
                case "KeyP":
                    this.switchHidden();
                    break;
                default:
                    // console.log(e.code);
                    break;
            }
        });
        new Sortable(this.linksContainer, {
            animation: 150,
            group: "links",
            onAdd: (event) => {
                const draggedID = event.item?.dataset.id;
                if (draggedID) this.moveLink(draggedID, "root");
            },
            onRemove: () => updateItemsOrder({ container: this.linksContainer }),
            onEnd: () => updateItemsOrder({ container: this.linksContainer }),
            draggable: ".link-card",
        });
        this.linksContainer.addEventListener("dragover", (event) => {
            event.preventDefault();
            this.linksContainer.classList.add("drag-over");
        });
        this.linksContainer.addEventListener("dragleave", (event) => {
            if (!this.linksContainer.contains(event.relatedTarget)) {
                this.linksContainer.classList.remove("drag-over");
            }
        });
        this.linksContainer.addEventListener("drop", (event) => {
            event.preventDefault();
            event.stopPropagation();
            this.linksContainer.classList.remove("drag-over");
            const draggedID = this.draggedLinkID || event.dataTransfer?.getData("text/plain");
            if (draggedID) {
                this.moveLink(draggedID, "root");
            }
        });
        this.currentWeatherIcon.addEventListener("mouseover", () => {
            const weatherHint = WeatherHintElement(this.currentWeather);
            this.currentWeatherContainer.querySelector(".hint")?.remove();
            this.currentWeatherContainer.append(weatherHint);
        });
        this.currentWeatherIcon.addEventListener("mouseleave", () => {
            this.currentWeatherContainer.querySelector(".hint")?.remove();
        })
    }
    openCreation(folderID) {
        const creationElement = CreationFormElement({
            linkItem: {
                parentID: folderID || "root",
            },
            headerText: "Додавання нового елемента",
            onSave: (itemData) => {
                this.saveLinkItem(itemData);
            },
        });
        this.app.append(creationElement);
    }
    openEditor(linkID) {
        const linkItem = getLinkItem(linkID);
        const creationElement = CreationFormElement({
            linkItem,
            headerText: "Редагування елемента",
            onSave: (itemData) => {
                this.saveLinkItem(itemData);
            },
            isEditing: true,
        });
        this.app.append(creationElement);
    }
    cutLink(id) {
        this.toMoveItemID = id;
        document.querySelector(`.link-card[data-id="${id}"]`)?.classList.add("to-move");
    }
    pasteLink(parentID = "root") {
        const link = getLinkItem(this.toMoveItemID);
        this.toMoveItemID = null;
        if (link) {
            this.moveLink(link.id, parentID);
        }

    }
    moveLink(linkID, parentID = "root") {
        const link = getLinkItem(linkID);
        if (!link || link.parentID === parentID) return;

        if (link.type === "folder") {
            let currentParentID = parentID;
            while (currentParentID !== "root") {
                if (currentParentID === linkID) return;
                const parentFolder = getLinkItem(currentParentID);
                if (!parentFolder) break;
                currentParentID = parentFolder.parentID;
            }
        }

        document.querySelector(`.link-card[data-id="${link.id}"]`)?.remove();
        link.parentID = parentID;
        link.index = Infinity;
        this.saveLinkItem({ linkData: link });
    }
    removeLink(id) {
        const parentID = getLinkItem(id)?.parentID;
        removeLinkItem(id);
        this.initData();
        if (parentID && parentID !== "root") {
            this.openFolder(parentID);
        }
    }
    openFolder(folderID = "root") {
        const folderItem = getLinkItem(folderID);
        const linkElements = getFolderLinkElements(folderID);
        this.app.querySelector(".modal__container")?.remove();
        let linksContainer;
        if (folderID === "root") {
            linksContainer = this.app.querySelector(".links-container");
        }
        else {
            const folderWindow = FolderModalElement({ folderItem, linkElements });
            linksContainer = folderWindow.querySelector(".modal__links-container");
            new Sortable(linksContainer, {
                animation: 150,
                group: "links",
                onAdd: () => {
                    const draggedID = this.draggedLinkID;
                    if (draggedID) this.moveLink(draggedID, folderID);
                },
                onRemove: () => updateItemsOrder({ container: linksContainer }),
                onEnd: () => updateItemsOrder({ container: linksContainer }),
                draggable: ".link-card",
            });
            const folderHeader = folderWindow.querySelector(".creation-header_container");
            folderHeader?.addEventListener("dragover", (event) => {
                event.preventDefault();
                event.stopPropagation();
                folderHeader.classList.add("drag-over");
            });
            folderHeader?.addEventListener("dragleave", () => {
                folderHeader.classList.remove("drag-over");
            });
            folderHeader?.addEventListener("drop", (event) => {
                event.preventDefault();
                event.stopPropagation();
                folderHeader.classList.remove("drag-over");
                const draggedID = this.draggedLinkID || event.dataTransfer?.getData("text/plain");
                if (draggedID) {
                    this.moveLink(draggedID, "root");
                }
            });
            this.app.append(folderWindow);
        }
        linksContainer.innerHTML = "";
        linksContainer.append(...linkElements);
        if (this.toMoveItemID) {
            document.querySelector(`.link-card[data-id="${this.toMoveItemID}"]`)?.classList.add("to-move");
        }
    }
    saveLinkItem({ linkData, isNew }) {
        const parentID = linkData?.parentID ?? "root";
        saveLinkItem({ link: linkData });
        this.openFolder(parentID);
    }
}

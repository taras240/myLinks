import { fromHtml } from "../functions/html.js";
import { getLinkIcons } from "../functions/iconLinks.js";
import { getFolderLinks } from "../functions/listWorker.js";

export function getFolderLinkElements(folderID) {
    const links = getFolderLinks(folderID);
    const elements = links
        ?.filter(item => item.parentID === folderID)
        .map((item, i) => {
            const element = getListItemElement({
                item,
            });
            return element;
        });
    elements.push(OpenCreationElement({ onClick: () => ui.openCreation(folderID) }));
    return elements;
}
export function getListItemElement({ item }) {
    const { type, id, index } = item;
    let element = null;
    switch (type) {
        case "folder":
            element = FolderElement(item);
            break;
        default:
            element = LinkElement(item);
            break;
    }
    let elementContainer = fromHtml(`
        <li class="link-card draggable"/>
    `);

    elementContainer.append(element);
    elementContainer.dataset.type = type;
    elementContainer.dataset.id = id;
    elementContainer.dataset.index = index;
    elementContainer.setAttribute("draggable", "true");
    elementContainer.setAttribute("data-private", Boolean(item.hidden));

    elementContainer.addEventListener("dragstart", (event) => {
        ui.draggedLinkID = id;
        event.dataTransfer?.setData("text/plain", id);
        elementContainer.classList.add("dragging");
    });
    elementContainer.addEventListener("dragend", () => {
        ui.draggedLinkID = null;
        elementContainer.classList.remove("dragging");
        elementContainer.closest(".links-container")?.classList.remove("drag-over");
    });

    if (type === "folder") {
        elementContainer.addEventListener("click", (e) => {
            e.stopPropagation();
            ui.openFolder(id);
        });
        elementContainer.addEventListener("dragover", (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (ui.draggedLinkID && ui.draggedLinkID !== id) {
                elementContainer.classList.add("drag-over");
            }
        });
        elementContainer.addEventListener("dragleave", () => {
            elementContainer.classList.remove("drag-over");
        });
        elementContainer.addEventListener("drop", (event) => {
            event.preventDefault();
            event.stopPropagation();
            elementContainer.classList.remove("drag-over");
            const draggedID = ui.draggedLinkID || event.dataTransfer?.getData("text/plain");
            if (draggedID) {
                ui.moveLink(draggedID, id);
            }
        });
    }
    return elementContainer;

}

export function LinkElement({ name, iconUrl, description, url, iconType = "google" }) {
    const icons = {
        ...getLinkIcons(url),
        user: iconUrl,
    }
    // if (url) {
    //     const domain = new URL(url)?.hostname;
    //     iconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
    // }
    // else {
    //     iconUrl = './src/img/link.png';
    // }
    const icon = icons[iconType] || './src/img/link.png'
    const element = fromHtml(`
        <a class="link-main-information" href="${url}" title="${description}">
            <img class="link-preview" src="${icon}">
            <div class="link-name">${name}</div>
        </a>
    `)
    element.querySelector("img").addEventListener("error", (event) => event.target.src = './src/img/link.png');
    return element;
}
export function FolderElement({ name, iconUrl, description, }) {
    const element = fromHtml(`
        <div class="link-main-information" title="${description}">
            <img class="link-preview" src="${iconUrl || "./src/img/folder.svg"}">
            <div class="link-name">${name}</div>
        </div>
    `)

    return element;
}
export function OpenCreationElement({ onClick }) {
    const element = fromHtml(`
        <li class="creation-card">
            <div class="link-main-information" title="Відкрити вікно створення елемента">
                <img class="link-preview" src="./src/img/add.png">
                <div class="link-name">Додати</div>
            </div>
        </li>
    `);
    element.addEventListener("click", (event) => {
        event.stopPropagation();
        onClick?.()
    });
    return element;
}
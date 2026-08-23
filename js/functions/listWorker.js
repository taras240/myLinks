import { getListItemElement, LinkElement, OpenCreationElement } from "../components/linkListElements.js";
import { fromHtml } from "./html.js";
import { getItemsListFromStorage, saveToStorage } from "./localData.js";
let links = [];
function normalizeLinks(links) {
    const normalized = links.map((link, index) => {
        link.id ??= crypto.randomUUID();
        link.parentID ??= "root";
        link.index ??= index;
        return link;
    }).sort((l1, l2) => l1.index - l2.index);
    return normalized;
}
export async function initLinkList() {
    const items = await getItemsListFromStorage();
    links = normalizeLinks(items);
}
export function getFolderLinks(folderID) {
    return links.filter(link => link.parentID === folderID).sort((l1, l2) => l1.index - l2.index);
}
export async function saveLinkList(items) {
    items ??= links;
    await saveToStorage({
        [MAIN_LIST_NAME]: items,
    });

    // localStorage.setItem(MAIN_LIST_NAME, JSON.stringify(items));
}
export function saveLinkItem({ link }) {
    const { id } = link;
    links = links.filter(link => link.id !== id);
    links.push(link);
    saveLinkList();
}
export function removeLinkItem(id) {
    const item = links.find(item => item.id === id);
    const folderID = item?.parentID ?? "root"
    // if (!item) return;

    links = links.filter(
        link => link.id !== id
    );
    updateItemsOrder({ folderID });
    saveLinkList();
}

export function updateItemsOrder({ container, folderID = "root" }) {
    if (container) {
        container.querySelectorAll(".link-card").forEach((element, index) => {
            const item = links.find(({ id }) => id === element.dataset.id);
            item.index = index;
        });
    }
    else {
        getFolderLinks(folderID).forEach((item, index) => item.index = index);
    }
    saveLinkList();
}
export function getLinkItem(linkID) {
    const linkData = links.find(({ id }) => linkID === id);
    return linkData;
}

function makeElement({ link, index, listName, parentContainer }) {
    let type = link.type ?? "link";

    let element = null;
    switch (link.type) {
        case "folder":
            break;
        default:
            element = LinkElement(link);
    }
    if (!element) return;

    let elementContainer = fromHtml(`
        <li class="link-card draggable"/>
    `);

    elementContainer.append(element);
    elementContainer.dataset.type = type;
    elementContainer.setAttribute("data-index", index);
    elementContainer.setAttribute("data-folder", listName);
    elementContainer.setAttribute("draggable", "true");
    elementContainer.setAttribute("data-private", Boolean(link.hidden));

    if (!SHOW_HIDDEN && link.hidden === true) {
        elementContainer.classList.add("hidden");
    }
    elementContainer.addEventListener("contextmenu", (event) => {
        event.stopPropagation();
        event.preventDefault();
        showContextMenu({
            posX: event.clientX,
            posY: event.clientY,
            item: link,
            event: event,
            listName: listName,
        });
    });
    elementContainer.addEventListener("dragstart", () => {
        parentContainer.classList.add("draggable-container");
        elementContainer.classList.add("dragging");
    });
    elementContainer.addEventListener("dragend", () => {
        elementContainer.classList.remove("dragging");
        changeElementPositionInList({
            element: elementContainer,
            link: link,
            listName: listName,
        });
        parentContainer.classList.remove("draggable-container");
    });

    if (type === "folder") {
        elementContainer.addEventListener("click", (e) => {
            e.stopPropagation();
            openFoler(link);
        })
    }
    return elementContainer;
}
import { fromHtml } from "../functions/html.js";
const HeaderElement = ({ title, onClose }) => {
    const element = fromHtml(`
            <div class="creation-header_container">
                <h2 class="creation-header">${title}</h2>
                <button class="header-btn close-btn"/>
            </div>
        `);
    element.querySelector(".close-btn").addEventListener("click", () => onClose?.());
    return element;
}
const LinksContainer = () => fromHtml(`
        <div class="modal__links-container links-container"/>
    `)
export function FolderModalElement({ folderItem, linkElements }) {
    const { id, name } = folderItem;
    const container = fromHtml(`
        <div id="folder_container" class="modal__container active" />
    `);
    container.dataset.parentID = id;
    const header = HeaderElement({ title: name, onClose: () => container.remove(), })
    const linksContainer = LinksContainer();
    linksContainer.dataset.parentID = id;
    container.append(header, linksContainer);
    return container;
}
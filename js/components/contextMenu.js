import { inputType } from "../enums/inputTypes.js"
import { fromHtml } from "../functions/html.js"

const ContextMenuContainer = ({ isSubmenu, items = [] }) => {
    const container = fromHtml(`
        <div class="context-menu"/>
    `);
    container.classList.toggle("submenu", isSubmenu);
    const contextElements = ContextMenuContent(items);
    container.append(...contextElements);
    return container;
};
const ContextMenuContent = (items = []) => {
    const elements = items.map(item => {
        if (!item?.type) return null
        return ContextMenuInputElement[item.type](item);
    })
    return elements.filter(Boolean);
}
export function setContextMenuPosition(contextMenu) {
    const setContextPosition = (contextMenu, isSubmenu) => {
        if (!isSubmenu) {
            contextMenu.style.left = event.x + "px";
            contextMenu.style.top = event.y + "px";
        }

        const dimensions = contextMenu.getBoundingClientRect();
        if (dimensions.right > window.innerWidth) {
            contextMenu.classList.add("to-left");
        }

        if (dimensions.bottom > window.innerHeight) {
            contextMenu.classList.add("to-top");
        }
    }
    const setSubmenuPositions = (contextMenu) => {
        const submenus = contextMenu.querySelectorAll(".submenu")
        submenus.forEach(submenu => {
            submenu.style.visibility = "hidden";
            submenu.style.display = "block";
            setContextPosition(submenu, true);
            submenu.style.visibility = "";
            submenu.style.display = "";
        })
    }

    setContextPosition(contextMenu);
    setSubmenuPositions(contextMenu);
}
export function ContextMenuElement({ menuItems, event }) {
    const contextMenu = ContextMenuContainer({ isSubmenu: false, items: menuItems });
    return contextMenu;
}

export const ContextMenuInputElement = {
    [inputType.button]: ({ label, onClick }) => {
        const element = fromHtml(`
            <button class="context-menu__item context-menu__button">${label}</button>
        `);
        element.addEventListener("click", (event) => onClick?.(event));
        return element;
    },
    [inputType.container]: ({ label, items }) => {
        const element = fromHtml(`
            <div class="context-menu__item context-menu__menu">${label}</div>
        `);
        const submenu = ContextMenuContainer({ isSubmenu: true, items });
        element.append(submenu);
        return element;
    }
}
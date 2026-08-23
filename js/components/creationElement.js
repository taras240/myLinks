import { fromHtml } from "../functions/html.js";
import { getLinkIcons } from "../functions/iconLinks.js";
import { inputElements } from "./inputElements.js";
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

const typeSelectorElement = ({ type = "link", url, isHidden }) => {
    const typeSelectorContainer = fromHtml(`
        <div class="element-type-selection"/>
    `);
    const linkRadioInput = inputElements.radio({
        label: "Посилання",
        id: "link",
        name: "element-type",
        value: "link",
        isChecked: type === "link",
    });
    const linkUrlInput = inputElements.textInput({
        id: "new-element-url",
        value: url,
        placeholder: "Введіть посилання"
    });
    const folderRadioInput = inputElements.radio({
        label: "Папка",
        id: "folder",
        name: "element-type",
        value: "folder",
        isChecked: type === "folder",
    });
    const isHiddenCheckboxInput = inputElements.checkbox({
        label: "Прихований",
        id: "new-element-visibility",
        isChecked: isHidden,
        value: "hidden",
    })
    typeSelectorContainer.append(
        linkRadioInput,
        linkUrlInput,
        folderRadioInput,
        isHiddenCheckboxInput
    );

    return typeSelectorContainer;
}
const iconSelectorElement = ({ url, iconUrl, iconType = "google" }) => {
    const selectorItem = ({ iconUrl, iconType, isChecked }) => fromHtml(`
        <div class="icon-selector">
            <input id="icon-selector__${iconType}" type="radio" name="icon-selector" ${isChecked ? "checked" : ""} value="${iconType}">
            <label for="icon-selector__${iconType}">
                <image id="icon-selector__${iconType}-image" src="${iconUrl}">
            </label>
        </div>
    `)
    const container = fromHtml(`
        <div class="icon-selector__container"/>
    `);

    const icons = {
        ...getLinkIcons(url),
        user: iconUrl,
    }
    const selectors = Object.keys(icons).map(type => {
        return selectorItem({ iconUrl: icons[type], iconType: type, isChecked: type === iconType })
    })
    const iconUrlInput = inputElements.textInput({
        placeholder: "Посилання на значок",
        id: "new-element-preview",
        value: iconUrl,
    })

    container.append(...selectors, iconUrlInput);

    iconUrlInput.addEventListener("change", event => {
        const iconUrl = event.target.value;
        container.querySelector(`#icon-selector__user-image`).src = iconUrl;
    });
    return container;

}
const creationFooterElement = ({ onSave, onCancel }) => {
    const footerContainer = fromHtml(`
        <div class="modal__footer-container"/>
    `);

    const saveButtonInput = inputElements.button({
        id: "saveElement",
        label: "Зберегти"
    });
    const cancelButtonInput = inputElements.button({
        id: "cancelElement",
        label: "Скасувати"
    });

    cancelButtonInput.addEventListener("click", () => onCancel?.());
    saveButtonInput.addEventListener("click", () => onSave?.());

    footerContainer.append(
        cancelButtonInput,
        saveButtonInput,
    );
    return footerContainer;
}
const getLinkValues = (container, referenceValues) => {
    const name = container.querySelector("#new-element-label").value || null;
    let url = container.querySelector("#new-element-url").value || null;
    const isFolder = container.querySelector("#folder").checked;
    const iconUrl = container.querySelector("#new-element-preview").value || null;
    const iconType = container.querySelector(".icon-selector input:checked")?.value ?? "google";
    const description = container.querySelector("#new-element-description").value || null;
    const isHidden = container.querySelector("#new-element-visibility").checked;
    if (url && !/^http(s){0,1}:\/\//i.test(url)) {
        url = `https://${url}`;
    }
    const newLink = {
        ...referenceValues,
        name,
        url,
        type: isFolder ? "folder" : "link",
        iconUrl,
        iconType,
        description,
        isHidden,
        index: referenceValues?.index ?? Infinity,
    };
    newLink.id ??= crypto.randomUUID()
    // if (!name || !url)
    return newLink;
}
export function CreationFormElement({
    linkItem = {},
    headerText = "Створити елемент",
    onClose,
    onSave,
    isEditing = false,
}) {
    const {
        name,
        id,
        url,
        isHidden = false,
        iconUrl,
        iconType,
        description,
        parentID,
        type,
        elementIndex,
    } = linkItem;
    console.log(linkItem);

    const creationContainer = fromHtml(`
        <div id="creator_container" class="modal__container active"/>
    `);
    const creationForm = fromHtml(`
        <div class="creation-form"/>
    `);

    creationContainer.append(
        HeaderElement({
            title: headerText,
            onClose: () => creationContainer?.remove(),
        }),
        creationForm,
    );

    const linkNameInput = inputElements.textInput({
        placeholder: "Назва елемента",
        id: "new-element-label",
        value: name,
    });
    const typeSelectorContainer = typeSelectorElement(linkItem);


    const descriptionInput = inputElements.textInput({
        placeholder: "Опис",
        id: "new-element-description",
        value: description,
    })
    const iconSelector = iconSelectorElement({ url, iconUrl, iconType });
    const footerContainer = creationFooterElement({
        onCancel: () => creationContainer?.remove(),
        onSave: () => {
            const linkData = getLinkValues(creationContainer, linkItem);
            onSave({ isNew: true, linkData })
            creationContainer?.remove();
        }

    });

    creationForm.append(
        linkNameInput,
        typeSelectorContainer,
        iconSelector,
        descriptionInput,
        footerContainer,
    );
    typeSelectorContainer.querySelector("#new-element-url")?.addEventListener("change", (event) => {
        const url = event.currentTarget.value;
        if (!url) return;
        if (!linkNameInput.value) {
            try {
                const domain = new URL(url).hostname;
                linkNameInput.value = domain;
            } catch (error) {
                console.warn(error);
            }
        }
        iconSelector.replaceWith(iconSelectorElement({ url, iconUrl, iconType }));
    })
    return creationContainer;
};
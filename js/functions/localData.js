const MAIN_LIST_NAME = "links-list";
const CUR_VERSION = 1;
const MIN_VERSION = 1;
export async function getFromStorage(propertyName) {
    const data = JSON.parse(localStorage.getItem(propertyName));
    return data;
}
export async function saveToStorage(data) {
    Object.keys(data).forEach(key => {
        localStorage.setItem(key, JSON.stringify(data[key]));
    })
}
export async function isLocalDataOK() {
    const version = await getFromStorage("version");
    const isSupportedVersion = version <= MIN_VERSION;
    const listData = await getFromStorage(MAIN_LIST_NAME);
    const hasMainListData = !!listData;
    return isSupportedVersion && hasMainListData;
}

export async function initDefaultLocalData() {
    await saveLinksToLocalStorage(MAIN_LIST_NAME);
    await saveToStorage({
        version: CUR_VERSION,
    });

    // localStorage.setItem("version", CUR_VERSION);
}

export async function saveLinksToLocalStorage(jsonName) {
    await fetch(`./src/${jsonName}.json`)
        .then((resp) => resp.json())
        .then((resp) => {
            saveToStorage({
                [jsonName]: resp,
            });
            // localStorage.setItem(jsonName, JSON.stringify(resp));
        });
}
export async function saveWidgetsData() {
    const { widgetsData } = window;
    await saveToStorage({
        [UI_CONFIG_NAME]: widgetsData,
    });
    // localStorage.setItem(UI_CONFIG_NAME, JSON.stringify(widgetsData));
}
export async function getItemsListFromStorage() {
    // const items = JSON.parse(localStorage.getItem(MAIN_LIST_NAME));
    const items = await getFromStorage(MAIN_LIST_NAME);
    const normalized = items.map(item => {
        item.parentID ??= "root";
        return item;
    });
    return normalized;
}


export async function exportData() {
    const linksData = await getItemsListFromStorage();
    const version = "1.0";
    const config = {};
    // const weatherConfig = JSON.parse(localStorage.getItem(OW_CONFIG_NAME));
    const weatherConfig = await getFromStorage(OW_CONFIG_NAME);
    const saveFile = { linksData, version, config, weatherConfig };
    const date = new Date().toLocaleDateString();
    const text = JSON.stringify(saveFile);
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${date}-linksExport.json`;
    link.click();

    URL.revokeObjectURL(url);
}
export async function importData({ onLoad }) {
    const input = document.createElement("input");

    input.type = "file";
    input.accept = ".json,application/json";

    input.addEventListener("change", () => {
        const file = input.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = async () => {
            try {
                const data = JSON.parse(reader.result);

                console.log("Імпортовані дані:", data);

                await restoreData(data);
                onLoad?.();
            } catch (error) {
                console.error("Некоректний JSON:", error);
            }
        };

        reader.onerror = () => {
            console.error("Не вдалося прочитати файл:", reader.error);
        };

        reader.readAsText(file);
    });

    input.click();
}
async function restoreData({ linksData, config, version, weatherConfig }) {
    if (linksData?.length) {
        await saveToStorage({
            [MAIN_LIST_NAME]: linksData,
        });
        // localStorage.setItem(MAIN_LIST_NAME, JSON.stringify(linksData));
    }
    if (weatherConfig) {
        await saveToStorage({
            weatherConfig,
        });
        // localStorage.setItem(OW_CONFIG_NAME, JSON.stringify(weatherConfig));
    }
    if (config) {
        await saveToStorage({
            config,
        });
        // localStorage.setItem("config", JSON.stringify(config));
    }
}

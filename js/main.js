import { initLinkList } from "./functions/listWorker.js";
import { getFromStorage, initDefaultLocalData, isLocalDataOK } from "./functions/localData.js";
import { UI } from "./ui.js";
window.SHOW_HIDDEN = false

window.MAIN_LIST_NAME = "links-list";
window.CACHE_STORAGE_NAME = "homepage-cached-data";
window.UI_CONFIG_NAME = "homepage-ui";
window.OW_CONFIG_NAME = "weatherConfig";

const CUR_VERSION = 2;
const MIN_VERSION = 2;
async function initWidgetsData() {
    const widgetsData = await getFromStorage(UI_CONFIG_NAME);
    window.widgetsData = widgetsData || {};
}
async function initOWConfig() {
    window.openWeatherConfig = await getFromStorage(OW_CONFIG_NAME);
}
async function initUI() {
    await initWidgetsData();
    await initOWConfig();
    const ui = new UI();
    window.ui = ui;
}
initUI();


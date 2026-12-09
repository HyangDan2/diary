const format = document.querySelector("#lab-format");
const formatResult = document.querySelector("#lab-format-result");
format?.addEventListener("change", () => {
  formatResult.value = format.value;
});

const openSettings = document.querySelector("#lab-open-settings");
const settings = document.querySelector("#lab-settings");
openSettings?.addEventListener("click", () => settings.showModal());
settings?.addEventListener("close", () => openSettings.focus());

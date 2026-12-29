import { createApp } from "vue";
import Preview from "./Preview.vue";
import "../../layouts/workspace/styles/reset.scss";
import "../../layouts/workspace/styles/_palette.scss";
import "../../layouts/workspace/styles/_field-focus.scss";
document.documentElement.dataset.owlLayout = "workspace";
createApp(Preview).mount("#app");

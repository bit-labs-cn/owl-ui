import { ElMessageBox, type ElMessageBoxOptions } from "element-plus";
import type { ConfirmationService } from "../../../ui/feedback/types";

function locked(options: ElMessageBoxOptions = {}): ElMessageBoxOptions {
  return { ...options, appendTo: document.body, closeOnClickModal: false, closeOnPressEscape: false };
}

function createBox(method: "confirm" | "prompt" | "alert"): ConfirmationService["confirm"] {
  return (message, title, options) => {
    const props = typeof title === "object" ? title : options;
    return ElMessageBox[method](message, typeof title === "string" ? title : "", locked(props));
  };
}

export const confirmation: ConfirmationService = {
  open: options => ElMessageBox(locked(options)),
  confirm: createBox("confirm"),
  prompt: createBox("prompt"),
  alert: createBox("alert")
};

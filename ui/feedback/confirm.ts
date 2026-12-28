import { uiKitRegistry } from "../contracts/layout";
import type { ConfirmationService } from "./types";

export const confirmation: ConfirmationService = {
  open: options => uiKitRegistry.require().confirmation.open(options),
  confirm: (...args) => uiKitRegistry.require().confirmation.confirm(...args),
  prompt: (...args) => uiKitRegistry.require().confirmation.prompt(...args),
  alert: (...args) => uiKitRegistry.require().confirmation.alert(...args)
};

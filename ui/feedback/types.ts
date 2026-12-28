import type { ElMessageBoxOptions, MessageBoxData } from "element-plus";

type Title = string | ElMessageBoxOptions;
type Content = NonNullable<ElMessageBoxOptions["message"]>;

export interface ConfirmationService {
  open(options: ElMessageBoxOptions): Promise<MessageBoxData>;
  confirm(
    content: Content,
    title?: Title,
    options?: ElMessageBoxOptions
  ): Promise<MessageBoxData>;
  alert(
    content: Content,
    title?: Title,
    options?: ElMessageBoxOptions
  ): Promise<MessageBoxData>;
  prompt(
    content: Content,
    title?: Title,
    options?: ElMessageBoxOptions
  ): Promise<MessageBoxData>;
}

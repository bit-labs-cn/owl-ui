import { inject, shallowReactive, ref, type InjectionKey, type Ref } from "vue";
import type { DialogOptions } from "./types";
export type {
  EventType,
  ArgsType,
  DialogProps,
  ButtonProps,
  DialogOptions
} from "./types";

/** 全局弹窗列表。打开、关闭和改标题都在这一个对象上。 */
export class DialogService {
  private readonly keys = new WeakMap<DialogOptions, symbol>();

  keyOf(options: DialogOptions) {
    if (!this.keys.has(options)) this.keys.set(options, Symbol("dialog"));
    return this.keys.get(options);
  }

  private readonly submitting = shallowReactive(new Set<DialogOptions>());
  private readonly closing = new WeakSet<DialogOptions>();
  readonly dialogs: Ref<DialogOptions[]> = ref([]);

  open(options: DialogOptions): void {
    const show = () => {
      this.dialogs.value.push({
        ...options,
        visible: true,
        appendToBody: true,
        closeOnClickModal: false,
        closeOnPressEscape: false
      });
    };
    if (options?.openDelay) {
      setTimeout(show, options.openDelay);
      return;
    }
    show();
  }

  isSubmitting(options: DialogOptions) {
    return this.submitting.has(options);
  }

  async confirm(options: DialogOptions) {
    const index = this.dialogs.value.indexOf(options);
    if (index < 0 || this.closing.has(options) || this.submitting.has(options))
      return;

    this.submitting.add(options);
    const closeLoading = () => this.submitting.delete(options);
    const done = () => {
      closeLoading();
      this.close(options, index, { command: "sure" });
    };
    try {
      if (!options.beforeSure) return done();
      await options.beforeSure(done, { options, index, closeLoading });
    } catch (error) {
      closeLoading();
      throw error;
    } finally {
      // 使用回调完成异步校验的表单可显式调用 closeLoading。
      if (!options.sureBtnLoading) closeLoading();
    }
  }

  cancel(options: DialogOptions) {
    const index = this.dialogs.value.indexOf(options);
    const done = () => this.close(options, index, { command: "cancel" });
    if (options.beforeCancel) options.beforeCancel(done, { options, index });
    else done();
  }

  close(options: DialogOptions, index: number, args?: any): void {
    index = this.dialogs.value.indexOf(options);
    const dialog = this.dialogs.value[index];
    if (!dialog || dialog !== options || this.closing.has(dialog)) return;
    this.submitting.delete(dialog);
    this.closing.add(dialog);
    dialog.visible = false;
    options.closeCallBack && options.closeCallBack({ options, index, args });
    const closeDelay = options?.closeDelay ?? 200;
    setTimeout(() => {
      const position = this.dialogs.value.indexOf(dialog);
      if (position >= 0) this.dialogs.value.splice(position, 1);
    }, closeDelay);
  }

  update(value: any, key = "title", index = 0): void {
    this.dialogs.value[index][key] = value;
  }

  closeAll(): void {
    this.submitting.clear();
    this.dialogs.value = [];
  }
}

export const dialogKey: InjectionKey<DialogService> = Symbol("owl.dialog");

export function useDialog() {
  const service = inject(dialogKey);
  if (!service) throw new Error("useDialog 必须在 Owl 应用的 setup 中调用");
  return service;
}

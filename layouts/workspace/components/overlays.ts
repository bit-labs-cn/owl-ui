import { defineComponent, h } from "vue";
import { ElDialog, ElDrawer } from "element-plus";

function overlay(name: string, control: typeof ElDialog | typeof ElDrawer) {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { attrs, slots, expose }) {
      let instance: any;
      expose({ handleClose: () => instance?.handleClose() });
      return () =>
        h(
          control as any,
          {
            ...(control === ElDialog ? { alignCenter: true } : {}),
            ...attrs,
            ref: (el: unknown) => {
              instance = el;
            },
            appendToBody: true,
            closeOnClickModal: false,
            closeOnPressEscape: false
          },
          slots
        );
    }
  });
}

export const OwlDialog = overlay("OwlDialog", ElDialog);
export const OwlDrawer = overlay("OwlDrawer", ElDrawer);

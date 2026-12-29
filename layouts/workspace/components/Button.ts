import { defineComponent, h, mergeProps, ref, type PropType } from "vue";
import { ElButton, type ButtonInstance } from "element-plus";
import type { OwlButtonIntent } from "../../../ui/contracts/button";
import { IconifyIconOffline } from "./ReIcon";
import { buttonIntents } from "./buttonIntents";
import { pressFeedback } from "./buttonMotion";

export default defineComponent({
  name: "OwlButton",
  inheritAttrs: false,
  props: {
    intent: String as PropType<OwlButtonIntent>
  },
  setup(props, { attrs, slots, expose }) {
    const button = ref<ButtonInstance>();
    expose({
      get ref() { return button.value?.ref; },
      get size() { return button.value?.size; },
      get type() { return button.value?.type; },
      get disabled() { return button.value?.disabled; },
      get shouldAddSpace() { return button.value?.shouldAddSpace; }
    });
    return () => {
      const action = props.intent && buttonIntents[props.intent];
      const bindings = mergeProps({ ref: button, onClickCapture: pressFeedback }, attrs);
      if (!action) return h(ElButton, bindings, slots);
      const icon = () => h(IconifyIconOffline, {
        icon: action.icon,
        "aria-hidden": "true"
      });
      return h(
        ElButton,
        { ...bindings, "data-owl-tone": action.tone, "data-owl-intent": props.intent },
        attrs.icon || slots.icon ? slots : { ...slots, icon }
      );
    };
  }
});

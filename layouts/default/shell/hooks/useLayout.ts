import { computed } from "vue";
import { useGlobal } from "@pureadmin/utils";

export function useLayout() {
  const { $storage } = useGlobal<GlobalPropertiesApi>();
  const layout = computed(() => $storage.layout.layout || "mix");

  function setLayout(value: string) {
    document.body.setAttribute("layout", value);
    if (layout.value !== value) {
      $storage.layout = { ...$storage.layout, layout: value };
    }
  }

  return { layout, setLayout };
}

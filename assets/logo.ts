import mark from "./mark.svg?url";

export function fallbackLogo(event: Event) {
  const image = event.target as HTMLImageElement;
  if (image.getAttribute("src") !== mark) image.src = mark;
}

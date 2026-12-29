import { copyTextToClipboard } from "@pureadmin/utils";

/** HTTP 开发站点可能没有异步剪贴板。保留点击事件内同步复制的机会。 */
export async function copyLink(
  url: string,
  browser: Pick<Navigator, "clipboard"> = navigator,
  fallback = copyTextToClipboard
): Promise<boolean> {
  try {
    if (browser.clipboard?.writeText) {
      await browser.clipboard.writeText(url);
      return true;
    }
  } catch {
    // 接口存在但浏览器拒绝写入时，继续尝试选区复制。
  }
  try {
    return fallback(url);
  } catch {
    return false;
  }
}

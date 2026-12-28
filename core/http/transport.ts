import Axios, { type AxiosRequestConfig, type CustomParamsSerializer } from "axios";
import { stringify } from "qs";

/** 默认请求超时：60 秒（axios 单位为毫秒） */
const DEFAULT_HTTP_TIMEOUT = 60_000;

function parseHttpTimeout(raw: unknown, fallback = DEFAULT_HTTP_TIMEOUT): number {
  if (raw === undefined || raw === null || raw === "") {
    return fallback;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) {
    return fallback;
  }
  return n;
}

// 相关配置请参考：www.axios-js.com/zh-cn/docs/#axios-request-config-1
const defaultConfig: AxiosRequestConfig = {
  // 开发环境走当前 Vite 同源，由 proxy 转发到 VITE_BASE_URL，避免浏览器 CORS
  // 生产环境使用打包时注入的 VITE_BASE_URL（通常为 /）
  baseURL: import.meta.env.DEV ? "" : (import.meta.env.VITE_BASE_URL ?? ""),
  // 请求超时：VITE_HTTP_TIMEOUT（毫秒），缺省 60000；单次请求可再传 timeout
  timeout: parseHttpTimeout(import.meta.env.VITE_HTTP_TIMEOUT),
  headers: {
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest"
  },
  // 数组格式参数序列化（https://github.com/axios/axios/issues/5142）
  paramsSerializer: {
    serialize: stringify as unknown as CustomParamsSerializer
  }
};

export const transport = Axios.create(defaultConfig);

export function setHttpTimeout(ms: unknown) {
  transport.defaults.timeout = parseHttpTimeout(ms);
}
